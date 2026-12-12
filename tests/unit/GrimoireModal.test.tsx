import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { GrimoireModal } from "@/components/modals/GrimoireModal";

describe("GrimoireModal", () => {
  it("closes when clicking directly on the dark backdrop but stays open on inner clicks", () => {
    const onClose = jest.fn();

    render(
      <GrimoireModal isOpen onClose={onClose} title="Inscribe New Tome">
        <p>Inner parchment content</p>
      </GrimoireModal>
    );

    // Clicking inner content should NOT close the modal
    fireEvent.click(screen.getByText("Inner parchment content"));
    expect(onClose).not.toHaveBeenCalled();

    // Clicking backdrop closes the modal immediately
    fireEvent.click(screen.getByTestId("grimoire-modal-backdrop"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes when pressing the Escape key", () => {
    const onClose = jest.fn();

    render(
      <GrimoireModal isOpen onClose={onClose} title="Summon New Author">
        <p>Form fields</p>
      </GrimoireModal>
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders nothing when isOpen is false", () => {
    const onClose = jest.fn();
    render(
      <GrimoireModal isOpen={false} onClose={onClose} title="Hidden Modal">
        <p>Hidden</p>
      </GrimoireModal>
    );

    expect(screen.queryByText("Hidden Modal")).not.toBeInTheDocument();
  });
});
