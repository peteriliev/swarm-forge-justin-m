import { createBdd, test as base } from "playwright-bdd";

export type EnteredDetails = {
  fullName: string;
  phone: string;
  postcode: string;
  cardNumber: string;
};

export type EnteredField = keyof EnteredDetails;

export type Probe = {
  status: number;
  contentType: string;
  body: Buffer;
};

export const test = base.extend<{ entered: EnteredDetails; probe: Probe }>({
  // playwright-bdd requires this argument to be an object pattern.
  entered: async ({}, use) => {
    await use(blankEntered());
  },
  probe: async ({}, use) => {
    await use(blankProbe());
  },
});

export const { Given, When, Then, Step } = createBdd(test);

function blankEntered(): EnteredDetails {
  return {
    fullName: "",
    phone: "",
    postcode: "",
    cardNumber: "",
  };
}

function blankProbe(): Probe {
  return {
    status: 0,
    contentType: "",
    body: Buffer.alloc(0),
  };
}
