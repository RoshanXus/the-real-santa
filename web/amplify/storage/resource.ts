import { defineStorage } from '@aws-amplify/backend';

// Gift photos live in S3, one file per gift: gifts/<your identity id>/<gift id>.jpg.
// Only you can upload or delete your photos. Any logged-in user can view them, so a gift
// can be shown to the people it matches with.
export const storage = defineStorage({
  name: 'giftPhotos',
  access: (allow) => ({
    'gifts/{entity_id}/*': [
      allow.authenticated.to(['read']),
      allow.entity('identity').to(['read', 'write', 'delete']),
    ],
  }),
});
