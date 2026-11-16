'use server';

import { redirect } from 'next/navigation';

import { extractCurrectMessage } from '@/app/api/chat/route';
import { withServerActionAuth } from '@/lib/auth/withAuth';
import { createChat } from '@/services/chat/create.service';

export async function newJobId() {
  return withServerActionAuth(async () => {
    return crypto.randomUUID();
  });
}

export async function newChat(formData: FormData) {
  return withServerActionAuth(async (uid) => {
    const rawMessages = formData.get('messages');
    const messages = rawMessages ? JSON.parse(rawMessages.toString()) : [];
    const { msg } = extractCurrectMessage(messages);
    const chat = await createChat({ uid, message: msg || '' });
    redirect(`/dashboard/chat/${chat.jobId}`);
  });
}

export async function changeChatTitle(formData: FormData) {
  return withServerActionAuth(async () => {
    formData.get('jobId');
    formData.get('title');
    // TODO: Implement this action, update the title of chat with provided jobId
  });
}
