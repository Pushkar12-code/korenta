import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import api from '../api/client';

const DEFAULT_WHATSAPP =
  import.meta.env.VITE_WHATSAPP_CHANNEL_URL ||
  'https://whatsapp.com/channel/0029VbDz6lk4inosisv9RQ1P';

export default function WhatsAppButton() {
  const [channelUrl, setChannelUrl] = useState(DEFAULT_WHATSAPP);

  useEffect(() => {
    let active = true;
    if (!import.meta.env.VITE_WHATSAPP_CHANNEL_URL) {
      api
        .get('/api/public-config')
        .then(({ data }) => {
          if (active && data?.whatsapp_channel_url) {
            setChannelUrl(data.whatsapp_channel_url);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, []);

  return (
    <a
      href={channelUrl}
      target="_blank"
      rel="noreferrer"
      title="Join CodeMint WhatsApp Channel"
      className="no-print fixed bottom-5 right-5 z-40 group inline-flex items-center gap-2 rounded-full bg-[#059669] hover:bg-[#047857] text-white px-4 py-3 shadow-[0_14px_30px_-10px_rgba(5,150,105,0.65)] hover:-translate-y-0.5 transition-all"
    >
      <MessageCircle className="h-5 w-5 shrink-0" />
      <span className="text-xs font-bold hidden sm:inline pr-0.5">WhatsApp Channel</span>
    </a>
  );
}
