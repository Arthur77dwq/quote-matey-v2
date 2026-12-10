# **Database Design — Quick Mental Model**

Your database has **5 main responsibilities: users' subscriptions, jobs, conversations, quotations, and quotation management.**

Think of it as:

![alt text](image.png)

## **What each table does**

| Table         | What it stores       | Why it exists                   |
| ------------- | -------------------- | ------------------------------- |
| Plan          | Subscription plans   | Define available plans          |
| PlanLimit     | Plan usage limits    | Control consumption             |
| Subscription  | User subscription    | Track payment status            |
| Usage         | User consumption     | Enforce limits                  |
| Job           | Work request         | Main business entity            |
| JobMember     | Job participants     | Collaboration                   |
| Chat          | Chat container       | One chat per job                |
| Conversation  | Individual messages  | Store chat history              |
| MessageMedia  | Attachments          | Store image/document references |
| Quote         | Quotation identity   | Manage quote lifecycle          |
| QuoteVersion  | Actual quote content | Preserve revisions              |
| QuoteAccess   | Authorized users     | Control visibility              |
| QuoteHealth   | Validation results   | Check completeness and accuracy |
| QuoteActivity | Activity history     | Track changes and actions       |

## **Most important relationships to remember**

1. **One Job → One Chat**
2. **One Job → Many Conversations**
3. **One Job → Many Quotes**
4. **One Conversation → Many MessageMedia**
5. **One Quote → Many QuoteVersions**
6. **One Quote → Many QuoteActivities**
7. **One QuoteVersion → One QuoteHealth**
8. **One Quote → Many QuoteAccess records**

## **Where does the actual quote live?**

This is particularly important:

- `Quote` = Which quotation is this?
- `QuoteVersion` = What does the quotation actually contain?
- `QuoteVersion.details` = Complete quotation in Markdown.
- `Quote.currentVersionId` = Which version is currently active?
- `QuoteHealth` = Has the quotation passed validation?
- `QuoteActivity` = What changes happened?

**Remember this mental model:**

- Job = Work
- Conversation = Discussion
- Quote = Quotation identity
- QuoteVersion = Quotation content
- QuoteHealth = Quality checks
- QuoteActivity = History
- QuoteAccess = Permissions
- Subscription = Usage entitlement

This is the core architecture of your database. Everything else supports these responsibilities.
