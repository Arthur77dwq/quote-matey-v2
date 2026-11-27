'use server';

import { redirect } from 'next/navigation';

import { withServerActionAuth } from '@/lib/auth/withAuth';
import { extractCurrectMessage } from '@/lib/utils/chat';
import { createChat } from '@/services/chat/create.service';

export async function newJobId() {
  return withServerActionAuth(async () => {
    return crypto.randomUUID();
  });
}

export async function newChat(formData: FormData) {
  return withServerActionAuth(async (uid) => {
    const rawMessage = formData.get('message');
    const message = rawMessage ? JSON.parse(rawMessage.toString()) : null;
    if (message) {
      const { msg } = extractCurrectMessage(message);
      const chat = await createChat({ uid, message: msg || '' });
      redirect(`/dashboard/chat/${chat.jobId}`);
    }
  });
}

export async function changeChatTitle(formData: FormData) {
  return withServerActionAuth(async () => {
    formData.get('jobId');
    formData.get('title');
    // TODO: Implement this action, update the title of chat with provided jobId
  });
}
