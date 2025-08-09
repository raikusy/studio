import { config } from 'dotenv';
config();

import '@/ai/flows/validate-solution-feedback.ts';
import '@/ai/flows/generate-step-by-step-plan.ts';