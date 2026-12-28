import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { Skeleton, feedback } from "../src/presentation/Mobile";
import { Slider } from "../src/ui";
import * as Haptics from "expo-haptics";
jest.mock("expo-haptics", () => ({
  notificationAsync: jest.fn(async () => {}),
  NotificationFeedbackType: { Success: "success" },
}));
test("screen reader can identify the loading state", () => {
  render(<Skeleton />);
  expect(
    screen.getByRole("progressbar", { name: "Yükleniyor" }).props
      .accessibilityState.busy,
  ).toBe(true);
});
test("slider announces formatted unit and supports increment", () => {
  const change = jest.fn();
  render(
    <Slider
      label="Gün"
      min={1}
      max={7}
      step={1}
      value={5}
      display="5 gün"
      onChange={change}
    />,
  );
  const slider = screen.getByRole("adjustable");
  expect(slider.props.accessibilityValue.text).toBe("5 gün");
  fireEvent(slider, "accessibilityAction", {
    nativeEvent: { actionName: "increment" },
  });
  expect(change).toHaveBeenCalledWith(6);
});
test("success triggers native feedback", () => {
  feedback();
  expect(Haptics.notificationAsync).toHaveBeenCalledWith("success");
});
