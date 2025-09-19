import { Injectable, signal } from '@angular/core';
import { GoogleGenAI, Type, GenerateContentResponse } from '@google/genai';
import { Recipe } from '../models/recipe.model';
import { v4 as uuidv4 } from 'uuid';

@Injectable({
  providedIn: 'root',
})
export class GeminiService {
  private ai: GoogleGenAI | null = null;
  apiKey = signal<string | null>(null);

  constructor() {
    const key = process.env.API_KEY;
    if (key) {
      this.ai = new GoogleGenAI({ apiKey: key });
      this.apiKey.set(key);
    }
  }

  isConfigured(): boolean {
    return this.ai !== null;
  }

  async generateRecipes(
    ingredients: string[],
    excludedIngredients: string[],
    diet: string,
    mealType: string,
    cookingTime: string,
    difficulty: string,
    cuisine: string,
    language: 'en' | 'bn'
  ): Promise<Recipe[]> {
    if (!this.ai) {
      throw new Error('Gemini API key not configured.');
    }

    const ingredientsString = ingredients.join(', ');
    const excludedIngredientsString = excludedIngredients.join(', ');

    let prompt = '';

    if (language === 'bn') {
      prompt = `আপনি একজন সৃজনশীল শেফ। এই উপাদানগুলি ব্যবহার করে ৩টি ভিন্ন রেসিপি তৈরি করুন: ${ingredientsString}।`;
      if (excludedIngredientsString) {
        prompt += ` অনুগ্রহ করে এই উপাদানগুলি বাদ দিন: ${excludedIngredientsString}।`;
      }
      if (diet !== 'none') prompt += ` রেসিপিটি অবশ্যই ${diet} হতে হবে।`;
      if (mealType !== 'any') prompt += ` এটি একটি ${mealType} ডিশ হতে হবে।`;
      if (cookingTime !== 'any') prompt += ` রান্নার সময় ${cookingTime} এর মধ্যে হতে হবে।`;
      if (difficulty !== 'any') prompt += ` রেসিপিটির স্তর ${difficulty} হতে হবে।`;
      if (cuisine !== 'any') prompt += ` এটি ${cuisine} রন্ধনপ্রণালীর হতে হবে।`;
      prompt += ' প্রতিটি রেসিপির জন্য একটি সৃজনশীল নাম, একটি সংক্ষিপ্ত বিবরণ, আনুমানিক প্রস্তুতির সময়, রান্নার সময়, অসুবিধা স্তর (Easy, Medium, Hard), রন্ধনপ্রণালীর ধরন, উপাদানগুলির একটি তালিকা এবং ধাপে ধাপে নির্দেশাবলী দিন। সম্পূর্ণ প্রতিক্রিয়া অবশ্যই বাংলা ভাষায় হতে হবে।';

    } else { // default to english
      prompt = `You are a creative chef. Generate 3 unique recipes using these ingredients: ${ingredientsString}.`;
      if (excludedIngredientsString) {
        prompt += ` Please exclude these ingredients: ${excludedIngredientsString}.`;
      }
      if (diet !== 'none') prompt += ` The recipes should be ${diet}.`;
      if (mealType !== 'any') prompt += ` They should be a ${mealType} dish.`;
      if (cookingTime !== 'any') prompt += ` The cooking time should be ${cookingTime}.`;
      if (difficulty !== 'any') prompt += ` The difficulty level should be ${difficulty}.`;
      if (cuisine !== 'any') prompt += ` The cuisine should be ${cuisine}.`;
      prompt += ' For each recipe, provide a creative name, a short description, estimated prep time, cooking time, difficulty level (Easy, Medium, or Hard), cuisine type, a list of ingredients, and step-by-step instructions.';
    }

    try {
      const response: GenerateContentResponse = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recipes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    recipeName: { type: Type.STRING },
                    description: { type: Type.STRING },
                    prepTime: { type: Type.STRING },
                    cookingTime: { type: Type.STRING },
                    difficulty: { type: Type.STRING, enum: ['Easy', 'Medium', 'Hard'] },
                    cuisine: { type: Type.STRING },
                    ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
                    instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['recipeName', 'description', 'prepTime', 'cookingTime', 'difficulty', 'cuisine', 'ingredients', 'instructions'],
                },
              },
            },
          },
        },
      });

      const jsonText = response.text.trim();
      const parsed = JSON.parse(jsonText) as { recipes: Omit<Recipe, 'id'>[] };
      return parsed.recipes.map(r => ({ ...r, id: uuidv4() }));

    } catch (error) {
      console.error('Error generating recipes with Gemini:', error);
      throw new Error('Failed to generate recipes. The model may be unable to create dishes with the provided criteria, or there might be a network issue. Please adjust your filters and try again.');
    }
  }

  async generateImage(recipeName: string): Promise<string> {
    if (!this.ai) {
      throw new Error('Gemini API key not configured.');
    }

    try {
      const response = await this.ai.models.generateImages({
        model: 'imagen-3.0-generate-002',
        prompt: `A delicious, appetizing, high-quality photograph of "${recipeName}". The dish should be beautifully plated and styled on a clean, light-colored background, looking fresh and ready to eat. Professional food photography.`,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png',
          aspectRatio: '16:9',
        },
      });

      return response.generatedImages[0].image.imageBytes;
    } catch (error) {
      console.error('Error generating image with Gemini:', error);
      // Return a placeholder or handle the error gracefully
      return '';
    }
  }
}