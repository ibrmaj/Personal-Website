export type Highlight = { kind: 'technical' | 'metric'; text: string };
export type PortfolioText = string | readonly (string | Highlight)[];

export const technical = (text: string): Highlight => ({ kind: 'technical', text });
export const metric = (text: string): Highlight => ({ kind: 'metric', text });
