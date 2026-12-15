import { useEffect, useState } from 'react';
import ScheduleEditor from '../../components/booking/ScheduleEditor';
import Button from '../../components/ui/Button';
import { PageTitle, Card } from '../../components/ui/Misc';
import { PageLoader, ErrorState } from '../../components/ui/States';
import { FormError } from '../../components/ui/Field';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';

export default function Settings() {
  const state = useFetch(() => api.get('/doctors/me/profile'), []);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  useEffect(() => {
    if (state.data) {
      const d = state.data.doctor;
      setDraft({ schedule: d.schedule, slotMinutes: d.slotMinutes, blockedDates: d.blockedDates || [], bio: d.bio || '' });
    }
  }, [state.data]);

  if (state.loading && !state.data) return <PageLoader />;
  if (state.error) return <ErrorState error={state.error} onRetry={state.reload} />;
  if (!draft) return null;

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await api.put('/doctors/me/schedule', draft);
      toast.success('Schedule saved. Patients will see the new availability immediately.');
    } catch (err) {
      setError(err.details ? Object.values(err.details)[0] : err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageTitle title="Availability" subtitle="Set your weekly hours, appointment length and days off" actions={<Button loading={saving} onClick={save}>Save changes</Button>} />
      <Card className="space-y-6 p-6">
        <FormError message={error} />
        <ScheduleEditor
          schedule={draft.schedule}
          onSchedule={(schedule) => setDraft((d) => ({ ...d, schedule }))}
          blockedDates={draft.blockedDates}
          onBlocked={(blockedDates) => setDraft((d) => ({ ...d, blockedDates }))}
          slotMinutes={draft.slotMinutes}
          onSlotMinutes={(slotMinutes) => setDraft((d) => ({ ...d, slotMinutes }))}
        />
        <div>
          <label htmlFor="bio" className="text-sm font-medium text-slate-700">Profile bio</label>
          <textarea id="bio" rows={4} value={draft.bio} onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm" />
        </div>
        <p className="text-sm text-slate-500">Existing bookings are kept when you change your hours. Cancel them from your schedule if needed.</p>
      </Card>
    </>
  );
}
