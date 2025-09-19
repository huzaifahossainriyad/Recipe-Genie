export interface Recipe {
  id: string;
  recipeName: string;
  description: string;
  prepTime: string;
  cookingTime: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  cuisine: string;
  ingredients: string[];
  instructions: string[];
  imageUrl?: string;
}