export const resume = {
  title: 'Ibrahim Majid’s resume',
  url: `${import.meta.env.BASE_URL}resume.pdf`,
  linkLabel: 'View resume',
  preview: { url: `${import.meta.env.BASE_URL}resume-preview.webp`, width: 1836, height: 2376 },
} satisfies { title: string; url: string; linkLabel: string; preview: { url: string; width: number; height: number } };
