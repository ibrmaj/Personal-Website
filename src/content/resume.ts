export const resume = {
  title: 'Ibrahim Majid’s resume',
  url: `${import.meta.env.BASE_URL}resume.pdf`,
  linkLabel: 'View resume',
  linkNote: 'Opens in a new tab.',
} satisfies { title: string; url: string; linkLabel: string; linkNote: string };
