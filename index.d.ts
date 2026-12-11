/// <reference types="react/canary" />

type Position = {
  role: string;
  company: string;
};

type Scroll = {
  delay?: Orchestration['delay'];
  margin?: UseInViewOptions['margin'];
  amount?: UseInViewOptions['amount'];
  isImmediate?: boolean;
};
