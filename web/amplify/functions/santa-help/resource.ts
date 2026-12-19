import { defineFunction } from '@aws-amplify/backend';

// "Ask Santa" on the FAQ page: a small RAG agent. It finds the FAQ answers and swap steps that match a question
// (retrieval), then has Amazon Bedrock write a short answer from only those (generation), citing them.
export const santaHelp = defineFunction({
  name: 'santa-help',
  entry: './handler.ts',
  timeoutSeconds: 20,
  memoryMB: 256,
  resourceGroupName: 'data',
});
