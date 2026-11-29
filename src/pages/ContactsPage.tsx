import React, { useState } from 'react';
import { Phone, MessageSquare, MapPin, Plus, Pencil, Trash2, Star, Shield } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations } from '@/i18n/translations';
import { api } from '@/services/api';
import { Contact } from '@/types/voiceshield';
import { ErrorState } from '@/components/ui/StateViews';

export function ContactsPage() {
  const { language, contacts, gps, refreshContacts, refreshDashboard, showToast } =
    useVoiceShieldStore();
  const t = getTranslations(language);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('Family');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRelationship('Family');
    setPhone('');
    setNotes('');
    setIsPrimary(false);
    setErrorMsg(null);
    setShowForm(false);
  };

  const startEdit = (c: Contact) => {
    setEditingId(c.id);
    setName(c.name);
    setRelationship(c.relationship);
    setPhone(c.phone);
    setNotes(c.notes || '');
    setIsPrimary(c.is_primary);
    setErrorMsg(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!name.trim() || !phone.trim()) {
      setErrorMsg('Please enter both name and valid phone number.');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await api.updateContact(editingId, { name, relationship, phone, notes, is_primary: isPrimary });
      } else {
        await api.addContact({ name, relationship, phone, notes, is_primary: isPrimary });
      }
      await refreshContacts();
      await refreshDashboard();
      resetForm();
      showToast('Contact saved');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save contact. Check phone number format.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteContact(id);
      await refreshContacts();
      await refreshDashboard();
      showToast('Contact deleted');
    } catch (err: any) {
      setErrorMsg(err?.message || t.common.error);
    }
  };

  const handleSetPrimary = async (c: Contact) => {
    try {
      await api.updateContact(c.id, { is_primary: true });
      await refreshContacts();
      showToast(`${c.name} set as primary contact`);
    } catch (err: any) {
      setErrorMsg(err?.message || t.common.error);
    }
  };

  const locLink =
    gps.latitude !== null && gps.longitude !== null
      ? `https://maps.google.com/?q=${gps.latitude.toFixed(6)},${gps.longitude.toFixed(6)}`
      : gps.label || 'Location unavailable';

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.contacts.title}</h1>
          <p className="text-lg sm:text-xl text-[var(--muted)] max-w-2xl">{t.contacts.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="inline-flex items-center justify-center gap-2 min-h-[60px] px-6 rounded-xl bg-[var(--forest)] text-white font-bold text-base cursor-pointer shrink-0 shadow-sm"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span>{t.contacts.addContact}</span>
        </button>
      </div>

      {errorMsg && <ErrorState message={errorMsg} />}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-6 sm:p-8 rounded-2xl border-2 border-[var(--forest)] bg-white space-y-5"
        >
          <h2 className="text-2xl font-extrabold text-[var(--text)]">
            {editingId ? t.contacts.editContact : t.contacts.addContact}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="contact-name" className="block text-base font-semibold">
                {t.contacts.name}
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[52px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--sage)]/30"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-rel" className="block text-base font-semibold">
                {t.contacts.relationship}
              </label>
              <select
                id="contact-rel"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full min-h-[52px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base"
              >
                {t.contacts.relationships.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-phone" className="block text-base font-semibold">
                {t.contacts.phone}
              </label>
              <input
                id="contact-phone"
                type="tel"
                required
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[52px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--sage)]/30"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-notes" className="block text-base font-semibold">
                {t.contacts.notes}
              </label>
              <input
                id="contact-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full min-h-[52px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--sage)]/30"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-3 text-base font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={isPrimary}
              onChange={(e) => setIsPrimary(e.target.checked)}
              className="w-5 h-5 accent-[var(--forest)]"
            />
            <span>{t.contacts.primary}</span>
          </label>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[56px] px-7 rounded-xl bg-[var(--forest)] text-white font-bold text-base cursor-pointer shadow-sm"
            >
              {t.contacts.save}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[56px] px-7 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-base cursor-pointer"
            >
              {t.contacts.cancel}
            </button>
          </div>
        </form>
      )}

      {contacts.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--border)] bg-white text-center text-lg text-[var(--muted)]">
          {t.contacts.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {contacts.map((c) => {
            const cleanPhone = c.phone.replace(/[^0-9+]/g, '');
            const smsMsg = encodeURIComponent(`EMERGENCY: I need assistance. My location: ${locLink}`);
            return (
              <article
                key={c.id}
                className="p-6 rounded-2xl border border-[var(--border)] bg-white flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-2xl font-extrabold text-[var(--text)]">{c.name}</h2>
                      <p className="text-base text-[var(--muted)]">{c.relationship}</p>
                    </div>
                    {c.is_primary && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[var(--sage-light)] text-[var(--forest)] text-xs font-bold uppercase border border-[var(--sage)]/20">
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.contacts.primaryBadge}
                      </span>
                    )}
                  </div>
                  <p className="text-lg font-semibold text-[var(--text)]">{c.phone}</p>
                  {c.notes && <p className="text-sm text-[var(--muted)]">{c.notes}</p>}
                </div>

                <div className="flex flex-wrap gap-2 pt-3 border-t border-[var(--border)]">
                  <a
                    href={`tel:${cleanPhone}`}
                    className="inline-flex items-center gap-2 min-h-[52px] px-4 rounded-xl bg-[var(--forest)] text-white font-bold text-base no-underline shadow-sm"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" />
                    <span>{t.contacts.call}</span>
                  </a>
                  <a
                    href={`sms:${cleanPhone}?body=${smsMsg}`}
                    className="inline-flex items-center gap-2 min-h-[52px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-base no-underline hover:bg-[var(--surface-secondary)] transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" aria-hidden="true" />
                    <span>{t.contacts.prepareSms}</span>
                  </a>
                  <a
                    href={`https://wa.me/?text=${smsMsg}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 min-h-[52px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-base no-underline hover:bg-[var(--surface-secondary)] transition-colors"
                  >
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                    <span>{t.contacts.shareLoc}</span>
                  </a>

                  {!c.is_primary && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(c)}
                      title={t.contacts.primary}
                      className="min-h-[52px] px-3 rounded-xl border border-[var(--border)] bg-white text-[var(--text)] cursor-pointer hover:bg-[var(--sage-light)] transition-colors"
                    >
                      <Star className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(c)}
                    aria-label={`Edit ${c.name}`}
                    className="min-h-[52px] px-3 rounded-xl border border-[var(--border)] bg-white text-[var(--text)] cursor-pointer hover:bg-[var(--bg-secondary)] transition-colors"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    aria-label={`Delete ${c.name}`}
                    className="min-h-[52px] px-3 rounded-xl border border-[var(--border)] bg-white text-[var(--terracotta)] cursor-pointer hover:bg-[var(--terracotta-light)] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="p-4 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/20 flex items-center gap-3 text-sm text-[var(--text-secondary)]">
        <Shield className="w-5 h-5 shrink-0 text-[var(--forest)]" aria-hidden="true" />
        <span>{t.contacts.privacyNote}</span>
      </div>
    </div>
  );
}
