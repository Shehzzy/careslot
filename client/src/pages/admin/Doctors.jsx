import { useState } from 'react';
import { Plus, Pencil, UserX } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal, { ConfirmDialog } from '../../components/ui/Modal';
import ScheduleEditor from '../../components/booking/ScheduleEditor';
import { Input, Textarea, FormError } from '../../components/ui/Field';
import { PageTitle, Table, Badge } from '../../components/ui/Misc';
import { AsyncBoundary } from '../../components/ui/States';
import { useFetch } from '../../hooks/useFetch';
import { useForm } from '../../hooks/useForm';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { money } from '../../lib/format';
import { scheduleSummary } from '../../lib/status';

const blank = { name: '', specialty: '', qualifications: '', bio: '', photo: '', fee: '', experienceYears: '', languages: 'English, Urdu', email: '', password: '', active: true };

function DoctorForm({ doctor, onClose, onSaved }) {
  const toast = useToast();
  const [schedule, setSchedule] = useState(doctor?.schedule || [1, 2, 3, 4, 5].map((day) => ({ day, start: '09:00', end: '13:00' })));
  const [blockedDates, setBlocked] = useState(doctor?.blockedDates || []);
  const [slotMinutes, setSlot] = useState(doctor?.slotMinutes || 30);
  const form = useForm({
    initial: doctor ? { ...blank, ...doctor, languages: (doctor.languages || []).join(', '), email: '', password: '' } : blank,
    validate: (v) => ({
      name: v.name.trim().length < 3 ? 'Enter the doctor’s name' : '',
      specialty: v.specialty.trim().length < 2 ? 'Enter a specialty' : '',
      fee: v.fee === '' || Number(v.fee) < 0 ? 'Enter a fee' : '',
      password: !doctor && v.email && v.password.length < 8 ? 'At least 8 characters' : '',
    }),
    onSubmit: async (v) => {
      const body = {
        name: v.name, specialty: v.specialty, qualifications: v.qualifications, bio: v.bio, photo: v.photo,
        fee: Number(v.fee), experienceYears: Number(v.experienceYears || 0),
        languages: v.languages.split(',').map((s) => s.trim()).filter(Boolean),
        active: v.active, schedule, blockedDates, slotMinutes,
        ...(!doctor && v.email && { email: v.email, password: v.password }),
      };
      if (doctor) await api.put(`/doctors/${doctor._id}`, body);
      else await api.post('/doctors', body);
      toast.success(doctor ? 'Doctor updated' : 'Doctor added');
      onSaved();
    },
  });

  return (
    <Modal open onClose={onClose} title={doctor ? `Edit ${doctor.name}` : 'Add doctor'} size="max-w-3xl">
      <form noValidate onSubmit={form.handleSubmit} className="space-y-5">
        <FormError message={form.submitError} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input form={form} name="name" label="Full name" required />
          <Input form={form} name="specialty" label="Specialty" required placeholder="e.g. Cardiology" />
          <Input form={form} name="qualifications" label="Qualifications" />
          <Input form={form} name="fee" label="Consultation fee (Rs.)" type="number" min="0" required />
          <Input form={form} name="experienceYears" label="Years of experience" type="number" min="0" />
          <Input form={form} name="languages" label="Languages" hint="Comma separated" />
          <Input form={form} name="photo" label="Photo URL" className="sm:col-span-2" />
        </div>
        <Textarea form={form} name="bio" label="Bio" rows={3} />
        {!doctor && (
          <fieldset className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
            <legend className="px-1 text-sm font-semibold text-slate-800">Doctor login (optional)</legend>
            <Input form={form} name="email" label="Email" type="email" />
            <Input form={form} name="password" label="Temporary password" type="password" autoComplete="new-password" />
          </fieldset>
        )}
        <ScheduleEditor schedule={schedule} onSchedule={setSchedule} blockedDates={blockedDates} onBlocked={setBlocked} slotMinutes={slotMinutes} onSlotMinutes={setSlot} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" checked={form.values.active} onChange={form.handleChange} className="size-4 accent-brand-600" /> Accepting bookings</label>
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={form.submitting}>{doctor ? 'Save changes' : 'Add doctor'}</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function Doctors() {
  const state = useFetch(() => api.get('/doctors/admin/all'), []);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const deactivate = async () => {
    setBusy(true);
    try {
      await api.del(`/doctors/${removing._id}`);
      toast.success(`${removing.name} is no longer accepting bookings`);
      state.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setRemoving(null);
    }
  };

  return (
    <>
      <PageTitle title="Doctors" subtitle="Profiles, fees and weekly schedules" actions={<Button onClick={() => setEditing('new')}><Plus className="size-4" /> Add doctor</Button>} />
      <AsyncBoundary state={state}>
        {({ doctors }) => (
          <Table head={['Doctor', 'Specialty', 'Fee', 'Days', 'Login', 'Status', '']} caption="Doctors">
            {doctors.map((d) => (
              <tr key={d._id} className="hover:bg-slate-50">
                <td className="px-4 py-3"><div className="flex items-center gap-3"><img src={d.photo} alt="" className="size-10 rounded-full object-cover" /><span className="font-medium">{d.name}</span></div></td>
                <td className="px-4 py-3">{d.specialty}</td>
                <td className="px-4 py-3">{money(d.fee)}</td>
                <td className="px-4 py-3 text-slate-600">{scheduleSummary(d.schedule) || '—'}</td>
                <td className="px-4 py-3 text-slate-600">{d.user?.email || '—'}</td>
                <td className="px-4 py-3">{d.active ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button type="button" onClick={() => setEditing(d)} aria-label={`Edit ${d.name}`} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Pencil className="size-4" /></button>
                    {d.active && <button type="button" onClick={() => setRemoving(d)} aria-label={`Deactivate ${d.name}`} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"><UserX className="size-4" /></button>}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </AsyncBoundary>
      {editing && <DoctorForm doctor={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); state.reload(); }} />}
      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} onConfirm={deactivate} loading={busy} title="Stop accepting bookings?" message={`${removing?.name} will be hidden from patients. Appointment history is kept. Doctors with upcoming bookings must have them cancelled first.`} confirmLabel="Deactivate" />
    </>
  );
}
