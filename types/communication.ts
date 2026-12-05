export type CommunicationLanguage = "bn" | "en";

export type CommunicationCard = {
  id: string;
  text: string;
  language: CommunicationLanguage;
  custom: boolean;
};

export type CommunicationFilter = "all" | CommunicationLanguage;
