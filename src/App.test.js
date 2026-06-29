import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders dashboard layout", () => {
  render(<App />);
  const titleElement = screen.getByText(/mobile admin/i);
  expect(titleElement).toBeInTheDocument();
});
