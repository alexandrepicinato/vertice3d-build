import { z } from 'zod';
export const profileSchema=z.object({name:z.string().trim().min(2).max(120),profession:z.string().max(100),registration:z.string().max(80),phone:z.string().max(40),companyName:z.string().max(120)});
export type UserProfile=z.infer<typeof profileSchema>;
