---
title: "Requirement: REQ-002 - Pasted images and files"
summary: "A paste, a drop, or the Upload button stores an image or a file on the server with type checks and metadata stripping, and places an image or a file card."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-002 - Pasted images and files

**Feature:** 0000246-images-and-files
**Source:** US-002
**Priority:** must-have

## User Story

As a participant, I paste or drop an image or a file onto the board, so that everyone sees the picture or opens the document.

## Functional Requirements
- A paste, a drop, or **Upload** sends each file to the file route. An image becomes an `image` item and any other file a `file` item.
- The server stores files in `canvas_files`, checks real types, strips image metadata, and serves files as ADR-0252 sets out.
- Everyone sees the image, scaled to at most 2,048 pixels for drawing. A file card shows the name and size, and **Download** saves it.
- The board image and snapshots keep the items. The board image draws an image as a framed placeholder.

## Acceptance Criteria
- [ ] AC-1: image upload
  - Given a PNG with a text chunk
  - When a person pastes it on the board
  - Then a second page draws the image and the stored bytes hold no text chunk
- [ ] AC-2: forged image
  - Given an HTML file named `cat.png`
  - When it uploads as an image
  - Then the server answers 415 and stores nothing
- [ ] AC-3: size cap
  - Given a file of 10 MB and one byte
  - When it uploads
  - Then the server answers 413 and stores nothing

## Dependencies
- ADR-0252

## Input Validation

- [ ] Input source: the upload route body and its `name` and `kind` query
- [ ] Allowed character pattern: any bytes. A name takes no control, line, path, or direction character
- [ ] maximum length: 10 MB a file, 200 code points a name
- [ ] Failure behaviour: 413 `file-too-large`, 415 `unsupported-type`, 409 `files-full`, or 400 `invalid-body`
- [ ] Logging policy: no log holds a file name or its bytes
