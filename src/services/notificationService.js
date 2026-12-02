import { supabase } from '../lib/supabaseClient';

function mapNotification(row) {
  return {
    id: row.id,
    notificationId: row.id,
    recipientId: row.recipient_id,
    senderId: row.sender_id,
    title: row.title,
    message: row.message,
    orderId: row.order_id,
    productId: row.product_id,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

export function subscribeToNotifications(userId, callback) {
  if (!supabase || !userId) {
    callback([]);
    return () => {};
  }

  let active = true;

  async function fetchNotifications() {
    try {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('recipient_id', userId)
        .order('created_at', { ascending: false })
        .limit(25);
      if (active) callback((data || []).map(mapNotification));
    } catch {
      if (active) callback([]);
    }
  }

  fetchNotifications();

  const channel = supabase
    .channel(`notif-${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `recipient_id=eq.${userId}`,
      },
      () => {
        fetchNotifications();
      }
    )
    .subscribe();

  return () => {
    active = false;
    supabase.removeChannel(channel);
  };
}

export async function markNotificationRead(notificationId) {
  if (!supabase || !notificationId) return;
  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
}

export async function markAllNotificationsRead(notifications) {
  if (!supabase || !notifications?.length) return;
  const unreadIds = notifications.filter((n) => !n.isRead).map((n) => n.id);
  if (unreadIds.length === 0) return;

  await supabase
    .from('notifications')
    .update({ is_read: true })
    .in('id', unreadIds);
}
