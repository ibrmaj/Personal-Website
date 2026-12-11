export const about = {
  name: 'Ibrahim Majid',
  greeting: "Hi, I'm Ibrahim.",
  introduction: 'I’m a Computer Science student at the University of Toronto.',
  links: [
    { label: 'GitHub', href: 'https://github.com/ibrmaj' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ibrahim-majid/' },
    { label: 'Email', href: 'mailto:ibrahim.majid@mail.utoronto.ca' },
  ],
} satisfies { name: string; greeting: string; introduction: string; links: readonly { label: string; href: string }[] };
