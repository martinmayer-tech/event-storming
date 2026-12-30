import type { StickyKind } from "@event-storming/board-model";

/**
 * A short guide to each sticky kind, for the tooltip of its tool rail button (ADR-0188). Each guide
 * has two or three lines: what the kind means, how to name it, and its colour and shape. The text
 * is the project's own, written from the method, and quotes no book.
 */
export const KIND_GUIDES: Readonly<Record<StickyKind, string>> = {
  "domain-event": [
    "Domain event: something that happened that matters here.",
    'Use the past tense, such as "Order placed".',
    "Orange rectangle, the backbone of the timeline.",
  ].join("\n"),
  command: [
    "Command: a request or decision that asks for an action.",
    'Use the imperative, such as "Place order".',
    "Blue arrow, placed before the event it causes.",
  ].join("\n"),
  actor: [
    "Actor: a person or role who acts or decides.",
    'Name the role, such as "Customer" or "Warehouse clerk".',
    "Small yellow rectangle.",
  ].join("\n"),
  policy: [
    "Policy: a rule that reacts to an event with a command.",
    'Write "Whenever X, then Y", such as "Whenever paid, ship".',
    "Lilac, with round corners.",
  ].join("\n"),
  "read-model": [
    "Read model: the information a person needs to decide.",
    'Name what it shows, such as "Open orders".',
    "Green, with cut top corners.",
  ].join("\n"),
  "external-system": [
    "External system: a system or outside force you depend on.",
    'Name it exactly, such as "Courier API", never a vague group.',
    "Pink hexagon.",
  ].join("\n"),
  aggregate: [
    "Aggregate: the thing that takes commands and keeps rules true.",
    'Use a noun, such as "Order" or "Basket".',
    "Pale teal octagon with a darker edge.",
  ].join("\n"),
  hotspot: [
    "Hotspot: a problem, question, risk, or disagreement.",
    'Write it plainly, such as "Who approves refunds?".',
    "Purple turned square. Pain points lists them.",
  ].join("\n"),
  opportunity: [
    "Opportunity: an idea or chance to make things better.",
    'Write the idea, such as "Self-service returns".',
    "Green turned square. Pain points lists them.",
  ].join("\n"),
  "value-created": [
    "Value created: someone gains money, time, or trust here.",
    'Name the gain, such as "Customer saves a trip".',
    "Small light green, with round corners.",
  ].join("\n"),
  "value-destroyed": [
    "Value destroyed: someone loses money, time, or trust here.",
    'Name the loss, such as "Customer waits a week".',
    "Small red, with round corners.",
  ].join("\n"),
  label: [
    "Label: free text that names a part of the board.",
    'Write a short heading, such as "Checkout" or "After payment".',
    "Black text with no card, moved and edited like a sticky.",
  ].join("\n"),
  glossary: [
    "Glossary: what a term means to this group.",
    'Write the term and its meaning, such as "Booking: a held seat".',
    "Pale blue-grey card, placed below the flow.",
  ].join("\n"),
};
