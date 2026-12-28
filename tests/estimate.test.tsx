import React from "react";
import {
  render,
  screen,
  fireEvent,
  cleanup,
} from "@testing-library/react-native";
import Prediction from "../src/EstimatePanel";
import { predictionInput } from "../src/prediction";
import { usePrefs } from "../src/preferences";
import type { Product } from "../src/models";
const item: Product = {
  id: "new",
  status: "open",
  updated: 0,
  until: 0,
  price: 845,
  rate: 125,
  kind: "bag",
  note: "secret",
  name: "private",
  url: "https://example.org",
};
const history = Array.from({ length: 50 }, (_, i): Product => ({
  ...item,
  id: String(i),
  status: i % 2 ? "bought" : "saved",
  updated: i + 2,
  decidedAt: i + 2,
  frozenAt: 1,
}));
const original = global.fetch;
afterEach(() => {
  cleanup();
  global.fetch = original;
  usePrefs.setState({ language: "tr", dark: false });
});
test("Anonymous chronological data excludes text, identifiers and exact inputs", () => {
  const input = predictionInput(item, history.slice().reverse());
  expect(input.history[0].saved).toBe(true);
  expect(Object.keys(input.history[0]).sort()).toEqual([
    "category",
    "hour",
    "income_band",
    "price_band",
    "reason",
    "saved",
    "work_band",
  ]);
  expect(JSON.stringify(input)).not.toMatch(/example.org|secret|private|845/);
});
test("Not enough data never sends a request or displays a percentage", () => {
  global.fetch = jest.fn();
  render(<Prediction item={item} history={[]} api="http://localhost" />);
  fireEvent.press(screen.getByText("Bu üründen vazgeçer miyim?"));
  expect(screen.getByText(/en az 40/)).toBeTruthy();
  expect(global.fetch).not.toHaveBeenCalled();
  expect(screen.queryByText(/%/)).toBeNull();
});
test.each(["ready", "unreliable"])(
  "Only display validated estimates after consent · %s",
  async (status) => {
    usePrefs.setState({ language: "en", dark: true });
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status,
        probability: status === "ready" ? 0.71 : null,
        samples: 50,
        validation_size: 12,
      }),
    });
    render(<Prediction item={item} history={history} api="http://localhost" />);
    fireEvent.press(screen.getByText("Could I skip this purchase?"));
    expect(global.fetch).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText("Send and estimate"));
    expect(
      await screen.findByText(
        status === "ready" ? /71%/ : /No reliable estimate/,
      ),
    ).toBeTruthy();
    if (status !== "ready") expect(screen.queryByText(/%/)).toBeNull();
  },
);
