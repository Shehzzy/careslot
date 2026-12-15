export const site = {
  name: 'CareSlot',
  tagline: 'Find the right doctor and book a confirmed appointment in under a minute.',
  authQuote: 'Healthcare that fits your schedule.',
  authImage: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1400&q=70',
  registerSubtitle: 'Create a patient account to book and manage appointments.',
  registerRoles: [],
  homeFor: (user) => ({ admin: '/admin', doctor: '/doctor' })[user?.role] || '/appointments',
  demoAccounts: [
    { label: 'Patient', email: 'patient@careslot.dev', password: 'Patient@123' },
    { label: 'Doctor', email: 'doctor@careslot.dev', password: 'Doctor@123' },
    { label: 'Admin', email: 'admin@careslot.dev', password: 'Admin@12345' },
  ],
};
