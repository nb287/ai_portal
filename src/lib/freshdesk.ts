interface FreshdeskTicketData {
  subject: string;
  description: string;
  email: string;
  priority: number; // 1=Low 2=Med 3=High 4=Urgent
  status: number; // 2=Open 3=Pending 4=Resolved 5=Closed
  type?: string;
}

interface FreshdeskResponse {
  id: number;
  subject: string;
  status: number;
  priority: number;
}

function getPriorityNumber(priority: string): number {
  const map: Record<string, number> = {
    LOW: 1,
    MEDIUM: 2,
    HIGH: 3,
    URGENT: 4,
  };
  return map[priority] || 2;
}

export async function createFreshdeskTicket(data: {
  subject: string;
  description: string;
  email: string;
  priority: string;
}): Promise<{ success: boolean; ticketId?: string; error?: string }> {
  const domain = process.env.FRESHDESK_DOMAIN;
  const apiKey = process.env.FRESHDESK_API_KEY;

  if (!domain || !apiKey) {
    // Freshdesk not configured — ticket saved locally only
    return { success: true, ticketId: undefined };
  }

  const ticketData: FreshdeskTicketData = {
    subject: data.subject,
    description: data.description,
    email: data.email,
    priority: getPriorityNumber(data.priority),
    status: 2, // Open
  };

  try {
    const res = await fetch(`https://${domain}.freshdesk.com/api/v2/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${apiKey}:X`).toString('base64')}`,
      },
      body: JSON.stringify(ticketData),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('Freshdesk error:', errText);
      return { success: false, error: `Freshdesk: ${res.status}` };
    }

    const result: FreshdeskResponse = await res.json();
    return { success: true, ticketId: String(result.id) };
  } catch (error) {
    console.error('Freshdesk connection error:', error);
    return { success: false, error: 'Ошибка подключения к Freshdesk' };
  }
}
