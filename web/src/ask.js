// "Ask Santa" from the FAQ page: the question goes to the santa-help agent (AppSync → Lambda: retrieval over the FAQ,
// then Amazon Bedrock writes the answer). Works signed in or not: visitors use the Cognito identity pool's guest role.
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';

const outputs = Object.values(import.meta.glob('../amplify_outputs.json', { eager: true, import: 'default' }))[0];
if (outputs) Amplify.configure(outputs);
const api = outputs ? generateClient() : null;
export const askOn = Boolean(api);

export async function askSanta(question) {
  const res = await api.queries.askSanta({ question }, { authMode: 'identityPool' });
  if (res.errors?.length) throw new Error(res.errors[0].message);
  const reply = res.data ? JSON.parse(res.data) : null;
  if (!reply?.answer) throw new Error('No answer');
  return reply;
}
