export const about = {
  greeting: "Hi, I'm Ibrahim.",
  paragraphs: [
    "I'm a Computer Science and Statistics student at the University of Toronto.",
    "I'm particularly interested in systems programming, low-level software and embedded systems. I also enjoy full-stack development and exploring different areas of software engineering.",
  ],
  links: [
    { label: 'GitHub', href: 'https://github.com/ibrmaj' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ibrahim-majid/' },
    { label: 'Email', href: 'mailto:ibrahim.majid@mail.utoronto.ca' },
  ],
} satisfies { greeting: string; paragraphs: readonly string[]; links: readonly { label: string; href: string }[] };
