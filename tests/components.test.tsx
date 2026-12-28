import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { Button } from "../src/ui";
import { ReasonPicker } from "../src/Reasons";
import Goals from "../src/Goals";
import InsightsScreen from "../src/InsightsScreen";
import { blank } from "../src/domain";
import { example } from "../src/insights";
import type { Commit } from "../src/models";

jest.mock("../src/Ice", () => () => null);
const press = (name: string) => fireEvent.press(screen.getByText(name));

test("Devre dışı düğme işlemi tetiklemez", () => {
  const action = jest.fn();
  render(
    <Button disabled onPress={action}>
      Kaydet
    </Button>,
  );
  press("Kaydet");
  expect(action).not.toHaveBeenCalled();
  screen.rerender(<Button onPress={action}>Kaydet</Button>);
  press("Kaydet");
  expect(action).toHaveBeenCalledTimes(1);
});

test("Alma nedenine ikinci kez dokununca seçim kalkar", () => {
  const change = jest.fn();
  render(<ReasonPicker value={null} onChange={change} />);
  press("Çok beğendim");
  expect(change).toHaveBeenCalledWith("like");
  screen.rerender(<ReasonPicker value="like" onChange={change} />);
  press("Çok beğendim");
  expect(change).toHaveBeenLastCalledWith(null);
});

function newGoal() {
  const commit = jest.fn<ReturnType<Commit>, Parameters<Commit>>();
  render(
    <Goals
      data={blank()}
      history={[]}
      commit={commit}
      focusId={null}
      scroll={{ current: null }}
    />,
  );
  press("Hedef oluştur");
  fireEvent.changeText(screen.getByLabelText("Hedef adı"), " Bisiklet ");
  return commit;
}

test("Sıfır tutarlı hedef kaydedilmez", () => {
  const commit = newGoal();
  fireEvent.changeText(screen.getByLabelText("Hedef tutarı (₺)"), "0");
  press("Kaydet");
  expect(screen.getByText(/pozitif bir hedef/)).toBeTruthy();
  expect(commit).not.toHaveBeenCalled();
});

test("Hedef ve birikim kuruş olarak ayrı kaydedilir", () => {
  const commit = newGoal();
  fireEvent.changeText(screen.getByLabelText("Hedef tutarı (₺)"), "1250,50");
  fireEvent.changeText(screen.getByLabelText("Toplam birikimim (₺)"), "20,05");
  press("Kaydet");
  expect(commit).toHaveBeenCalledTimes(1);
  const [data, id] = commit.mock.calls[0];
  expect(data.goals[id]).toMatchObject({
    name: "Bisiklet",
    target: 125050,
    actual: 2005,
  });
  expect(screen.queryByLabelText("Hedef adı")).toBeNull();
});

test("Örnek rapor dönem değiştirir ve boş geçmişe döner", () => {
  render(<InsightsScreen history={[]} />);
  press("Örnek raporu incele");
  expect(screen.getByText(/Günlük/)).toBeTruthy();
  press("30 gün");
  expect(screen.getByText(/^5 günlük$/)).toBeTruthy();
  press("90 gün");
  expect(screen.getByText(/15 günlük/)).toBeTruthy();
  press("Geri dön");
  expect(screen.getByText("Bu dönemde karar yok")).toBeTruthy();
});

test("API yanıt vermediğinde yerel rapor kullanılır", async () => {
  const original = global.fetch;
  global.fetch = jest.fn().mockRejectedValue(new Error("offline"));
  try {
    render(<InsightsScreen history={example()} api="http://localhost:8001" />);
    expect(await screen.findByText(/Rapor cihazda hesaplandı/)).toBeTruthy();
    expect(screen.getByText(/Günlük/)).toBeTruthy();
  } finally {
    global.fetch = original;
  }
});
