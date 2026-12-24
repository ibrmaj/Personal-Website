export const about = {
  greeting: "Hi, I'm Ibrahim.",
  introduction: "I'm a Computer Science student at the University of Toronto with a particular interest in systems programming, low-level software, and embedded systems. I also enjoy working on full-stack applications and exploring new technologies.",
  explore: {
    heading: 'Explore the board.',
    switches: 'Toggle the switches',
    mystery: ' to learn more about me, or experiment with the Mystery button and DIP configuration',
    closing: ". There's more to this board than meets the eye.",
  },
  links: [
    { label: 'GitHub', href: 'https://github.com/ibrmaj' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ibrahim-majid/' },
    { label: 'Email', href: 'mailto:ibrahim.majid@mail.utoronto.ca' },
  ],
} satisfies { greeting: string; introduction: string; explore: { heading: string; switches: string; mystery: string; closing: string }; links: readonly { label: string; href: string }[] };
