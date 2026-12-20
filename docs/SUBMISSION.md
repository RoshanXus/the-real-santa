# Winter Hacks submission: paste-ready answers

Form closes at **midnight IST, 20 December 2026**. Needs: repo, writeup, demo video under 3 minutes (YouTube, public or unlisted). AWS use must be shown in the video.

## Ready now

- **Project name:** The Real Santa
- **One-line pitch:** Swap the gifts you won't use for ones you will, with a stranger you never have to trust: refundable deposits, one courier for both parcels, and an AI packing check on AWS.
- **Live URL:** https://main.d36xtlg4z8wfey.amplifyapp.com
- **Repo (public):** https://github.com/RoshanXus/the-real-santa
- **Demo video:** https://youtu.be/A26TeU9ojRk
- **Writeup:** https://github.com/RoshanXus/the-real-santa/blob/main/docs/WRITEUP.md (or paste the text of docs/WRITEUP.md)
- **AWS services:** Amplify Hosting, Amplify Gen 2, Cognito, AppSync, DynamoDB, Lambda, API Gateway, Secrets Manager, SSM Parameter Store, EventBridge, S3, Rekognition, SES, CloudWatch, SNS, SQS (Bedrock built, account access pending)
- **AI coding tools:** Claude Code (with subagents for QA, security, UI/UX and performance reviews), graphify
- **Team:** solo
- **How to test:** Sign up with email or Google, then ask for any gift: the sample people answer on their own. To test two real accounts at once, use a normal window plus an incognito window (or two browsers). Add `?demo` to the URL to see courier failures. No real money moves.

## Still to do (you)

- [ ] **Demo video** (under 3:00, YouTube public or unlisted). Show AWS on screen.
- [ ] **Resume** as a public Google Drive link (needed for the Amazon fast-track).
- [ ] **Student verification** on AWS Builder Center (mandatory; can be after submitting). Add a profile picture and bio.
- [ ] **Submit the form** before midnight IST.

## Video plan (about 2:45)

1. **0:00 to 0:20** The problem: a cupboard of unused gifts, and why swapping with a stranger feels risky. Show the home page.
2. **0:20 to 1:40** One swap between two accounts (normal window + incognito): list with photo (Rekognition suggestions), ask, offer, accept, deposit (demo checkout), packing photo, pickup, courier steps, "It matches", deposit refunded.
3. **1:40 to 2:30** AWS on screen: the Amplify build for `main`, the swap-server Lambda, DynamoDB rows for the swap, the SES email in Gmail, CloudWatch alarms.
4. **2:30 to 2:45** Close: "The other person can be a total stranger. Their deposit is what keeps them honest."
