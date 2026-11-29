import React, { useEffect, useState } from 'react';
import { Phone, MessageSquare, Share2, Copy, CheckCircle2, Info } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations } from '@/i18n/translations';
import { api } from '@/services/api';

export function CommunicationPage() {
  const { language, activeIncident, contacts, gps, settings, showToast } = useVoiceShieldStore();
  const t = getTranslations(language);

  const [messageText, setMessageText] = useState('');
  const [commStatus, setCommStatus] = useState<string>(t.communication.statusNotice);

  const buildFallbackMessage = () => {
    const locLink =
      gps.latitude !== null && gps.longitude !== null
        ? `https://maps.google.com/?q=${gps.latitude.toFixed(6)},${gps.longitude.toFixed(6)}`
        : gps.label || 'Location not shared';
    const incCode = activeIncident?.incident_code || 'NONE';
    const prefix = settings.user_name ? `${settings.user_name} - ` : '';
    return `EMERGENCY: ${prefix}I need assistance. My location is ${locLink}. My incident ID is ${incCode}. Please contact me immediately.`;
  };

  useEffect(() => {
    let mounted = true;
    if (activeIncident) {
      api
        .prepareMessage(activeIncident.id, { user_name: settings.user_name })
        .then((res) => {
          if (mounted) setMessageText(res.message_text);
        })
        .catch(() => {
          if (mounted) setMessageText(buildFallbackMessage());
        });
    } else {
      setMessageText(buildFallbackMessage());
    }
    return () => {
      mounted = false;
    };
  }, [activeIncident?.id, gps.latitude, gps.longitude, settings.user_name]);

  const primaryContact = contacts.find((c) => c.is_primary) || contacts[0];
  const secondaryContact = contacts.find((c) => c.id !== primaryContact?.id);
  const caregiverContact = contacts.find((c) => c.relationship.toLowerCase().includes('caregiver'));

  const encodedMsg = encodeURIComponent(messageText);
  const smsUri = `sms:${primaryContact ? primaryContact.phone.replace(/[^0-9+]/g, '') : ''}?body=${encodedMsg}`;
  const whatsappUri = `https://wa.me/?text=${encodedMsg}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCommStatus(t.communication.copied);
      showToast(t.communication.copied);
    } catch {
      showToast('Copy not supported in this browser');
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'VoiceShield SOS Emergency', text: messageText });
        setCommStatus(t.communication.sharedDone);
      } catch {
        // user cancelled share
      }
    } else {
      await handleCopy();
    }
  };

  const quickCalls = [
    { label: 'India Emergency — 112', phone: '112' },
    { label: 'Delhi Ambulance (CATS) — 102', phone: '102' },
    { label: 'CATS Helpline — 1099', phone: '1099' },
    { label: 'Apollo Emergency — 1066', phone: '1066' },
    { label: 'Manipal MARS — 011-40407070', phone: '01140407070' },
  ];

  if (primaryContact) {
    quickCalls.push({ label: `Primary: ${primaryContact.name}`, phone: primaryContact.phone });
  }
  if (secondaryContact) {
    quickCalls.push({ label: `Secondary: ${secondaryContact.name}`, phone: secondaryContact.phone });
  }
  if (caregiverContact && caregiverContact.id !== primaryContact?.id && caregiverContact.id !== secondaryContact?.id) {
    quickCalls.push({ label: `Caregiver: ${caregiverContact.name}`, phone: caregiverContact.phone });
  }

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.communication.title}</h1>
        <p className="text-lg sm:text-xl text-[var(--muted)] max-w-2xl">{t.communication.subtitle}</p>
      </div>

      {!activeIncident && (
        <div className="p-4 rounded-xl bg-[var(--teal-light)] border border-[var(--teal)]/20 flex items-center gap-3 text-base">
          <Info className="w-5 h-5 shrink-0 text-[var(--teal)]" aria-hidden="true" />
          <span className="text-[var(--text-secondary)]">{t.communication.noIncidentBanner}</span>
        </div>
      )}

      {/* One-Touch Calling */}
      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-white space-y-5">
        <h2 className="text-2xl font-extrabold text-[var(--text)]">{t.communication.oneTouchTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {quickCalls.map((item) => (
            <a
              key={item.label}
              href={`tel:${item.phone.replace(/[^0-9+]/g, '')}`}
              onClick={() => setCommStatus(t.communication.callInitiated)}
              className="flex items-center justify-between gap-3 p-4 min-h-[64px] rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-bold text-base hover:bg-[var(--surface-secondary)] no-underline transition-colors"
            >
              <span className="truncate">{item.label}</span>
              <Phone className="w-5 h-5 shrink-0 text-[var(--terracotta)]" aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      {/* Message Sharing */}
      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-white space-y-5">
        <h2 className="text-2xl font-extrabold text-[var(--text)]">{t.communication.smsTitle}</h2>
        <textarea
          rows={4}
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          aria-label={t.communication.smsTitle}
          className="w-full p-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-lg text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--teal)]/30"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <a
            href={smsUri}
            onClick={() => setCommStatus(t.communication.smsOpened)}
            className="flex items-center justify-center gap-2.5 min-h-[64px] px-6 rounded-xl bg-[var(--forest)] text-white font-bold text-lg no-underline shadow-sm"
          >
            <MessageSquare className="w-5 h-5" aria-hidden="true" />
            <span>{t.communication.sendSms}</span>
          </a>

          <a
            href={whatsappUri}
            target="_blank"
            rel="noreferrer"
            onClick={() => setCommStatus(t.communication.whatsappOpened)}
            className="flex items-center justify-center gap-2.5 min-h-[64px] px-6 rounded-xl border-2 border-[var(--sage)] bg-[var(--sage-light)] text-[var(--forest)] font-bold text-lg no-underline hover:bg-[var(--sage)]/20 transition-colors"
          >
            <Share2 className="w-5 h-5" aria-hidden="true" />
            <span>{t.communication.shareWhatsapp}</span>
          </a>

          <button
            type="button"
            onClick={handleNativeShare}
            className="flex items-center justify-center gap-2.5 min-h-[60px] px-6 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-base cursor-pointer hover:bg-[var(--surface-secondary)] transition-colors"
          >
            <Share2 className="w-5 h-5" aria-hidden="true" />
            <span>{t.communication.nativeShare}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center justify-center gap-2.5 min-h-[60px] px-6 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-base cursor-pointer hover:bg-[var(--surface-secondary)] transition-colors"
          >
            <Copy className="w-5 h-5" aria-hidden="true" />
            <span>{t.communication.copyMessage}</span>
          </button>
        </div>

        <div
          className="p-4 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/20 flex items-center gap-3 text-base font-medium text-[var(--forest)]"
          aria-live="polite"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{commStatus}</span>
        </div>
      </section>
    </div>
  );
}
