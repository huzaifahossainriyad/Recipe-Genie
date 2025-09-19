import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';

import { GeminiService } from '../services/gemini.service';
import { Recipe } from '../models/recipe.model';
import { translations } from '../i18n/translations';
import { AppComponent } from '../app.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  geminiService = inject(GeminiService);
  app = inject(AppComponent);
  private fb = inject(FormBuilder);

  recipes = signal<Recipe[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  loadingImages = signal<Record<string, boolean>>({});
  submitted = signal(false);

  recipeForm: FormGroup;

  t = computed(() => this.app.t());

  constructor() {
    this.recipeForm = this.fb.group({
      ingredients: this.fb.array([], [Validators.required, Validators.minLength(1)]),
      excludedIngredients: this.fb.array([]),
      diet: ['none'],
      mealType: ['any'],
      cookingTime: ['any'],
      difficulty: ['any'],
      cuisine: [''],
    });
  }

  get ingredients() {
    return this.recipeForm.get('ingredients') as FormArray;
  }

  get excludedIngredients() {
    return this.recipeForm.get('excludedIngredients') as FormArray;
  }

  addIngredient(input: HTMLInputElement): void {
    const value = input.value.trim();
    if (value) {
      this.ingredients.push(this.fb.control(value));
      input.value = '';
    }
  }

  removeIngredient(index: number): void {
    this.ingredients.removeAt(index);
  }

  addExcludedIngredient(input: HTMLInputElement): void {
    const value = input.value.trim();
    if (value) {
      this.excludedIngredients.push(this.fb.control(value));
      input.value = '';
    }
  }

  removeExcludedIngredient(index: number): void {
    this.excludedIngredients.removeAt(index);
  }

  async generateRecipes(): Promise<void> {
    if (this.recipeForm.invalid) {
      this.recipeForm.markAllAsTouched();
      return;
    }
    this.submitted.set(true);
    this.loading.set(true);
    this.error.set(null);
    this.recipes.set([]);
    this.loadingImages.set({});

    const formValue = this.recipeForm.value;

    try {
      const generatedRecipes = await this.geminiService.generateRecipes(
        formValue.ingredients,
        formValue.excludedIngredients,
        formValue.diet,
        formValue.mealType,
        formValue.cookingTime,
        formValue.difficulty,
        formValue.cuisine || 'any',
        this.app.language()
      );
      this.recipes.set(generatedRecipes);
      
      generatedRecipes.forEach(recipe => {
        this.generateImage(recipe);
      });

    } catch (e: any) {
      this.error.set(e.message || 'An unknown error occurred.');
    } finally {
      this.loading.set(false);
    }
  }

  async generateImage(recipe: Recipe): Promise<void> {
    this.loadingImages.update(images => ({ ...images, [recipe.id]: true }));
    try {
      const imageBytes = await this.geminiService.generateImage(recipe.recipeName);
      if(imageBytes) {
        this.recipes.update(recipes => 
          recipes.map(r => r.id === recipe.id ? { ...r, imageUrl: `data:image/png;base64,${imageBytes}` } : r)
        );
      }
    } catch(e) {
      console.error(`Failed to generate image for ${recipe.recipeName}`, e);
    } finally {
      this.loadingImages.update(images => ({ ...images, [recipe.id]: false }));
    }
  }
}
