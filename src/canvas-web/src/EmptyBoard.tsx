type EmptyBoardProps = {
  /** False for a viewer, who gets a short note and no editing tools. */
  canEdit: boolean;
  /** Adds a domain event in the middle of the view. */
  onAddEvent(): void;
  /** Opens the tutorial panel. */
  onTutorial(): void;
};

/**
 * The empty board state (ADR-0183). It sits over the board and lets every press outside its buttons
 * reach the board, so a double-click anywhere still adds a sticky.
 */
export function EmptyBoard({ canEdit, onAddEvent, onTutorial }: EmptyBoardProps) {
  if (!canEdit) {
    return (
      <div className="empty-board">
        <div className="empty-board-card">
          <h2>This board is empty</h2>
          <p>Stickies show here as soon as someone adds them.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="empty-board">
      <svg className="empty-board-arrow" width="340" height="140" viewBox="0 0 340 140" fill="none" aria-hidden="true">
        <path d="M8 20 C 120 20, 220 40, 320 120" stroke="#8a8a82" strokeWidth="2" strokeDasharray="6 6" />
        <path d="M306 108 L 322 122 L 302 126" stroke="#8a8a82" strokeWidth="2" />
      </svg>
      <div className="empty-board-card">
        <div className="empty-board-target" aria-hidden="true">
          <span>Your first event</span>
        </div>
        <h2>Start with what happened</h2>
        <p>
          Drag an orange <b>Domain event</b> from the rail, or double-click anywhere on the board. Write it in the past
          tense, such as “Order placed”.
        </p>
        <div className="empty-board-actions">
          <button type="button" className="es-button es-button-primary" onClick={onAddEvent}>
            Add a domain event
          </button>
          <button type="button" className="es-button es-button-secondary" onClick={onTutorial}>
            Take the tutorial
          </button>
        </div>
        <p className="empty-board-note">You can also import a board from a JSON file in your menu.</p>
      </div>
    </div>
  );
}
