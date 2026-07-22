# Generated PDF layout

One A4 page, Narretrieve brand palette (coral `#CF7752`, ink `#231F20`, navy `#172A36`, paper `#F8F8F8`), Helvetica (closest standard-PDF match to Poppins that requires no font embedding — keeps files small for field bandwidth).

```
┌──────────────────────────────────────────────────────────────┐
│ NARRETRIEVE (coral, bold)          MULTIMEDIA CONSENT FORM   │
│ STORIES FOR A BETTER WORLD    narretrieve.com · hello@…      │
│ ━━━━━━━━━━━━━━━━━━ coral rule ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ PROJECT DETAILS (coral kicker)                               │
│ Project name        Project location         Date            │
│                                                              │
│ PARTICIPANT DETAILS                          ┌────────────┐  │
│ Full name……  Age……                           │            │  │
│ Phone……      Email……                         │  bio photo │  │
│ ID/passport… Organization…                   │            │  │
│ Role……       Consent language…               │            │  │
│ (Guardian rows appear when participant <18)  └────────────┘  │
│                                                              │
│ CONSENT GIVEN                                                │
│ [X] photographed        [X] image/voice/story use            │
│ [X] filmed              [X] can ask questions                │
│ [X] audio recorded      [X] understands uses                 │
│ [X] interviewed         [X] information is true              │
│ [X] name used           [X] signing voluntarily              │
│   (coral filled box = agreed, empty box = not agreed)        │
│                                                              │
│ WHAT YOU ARE AGREEING TO                                     │
│ 6.4pt legal text, grey — full uses list + withdrawal route   │
│                                                              │
│ NOTES (only when present)                                    │
│                                                              │
│   ~~signature image~~          ~~staff signature~~           │
│ ──────────────────────       ──────────────────────          │
│ PARTICIPANT SIGNATURE        NARRETRIEVE STAFF …             │
│ Name (+ guardian if <18)     Staff name                      │
│ Signed at: 22 Jul 2026 09:07 Assignment code: K7M2QX         │
│                                                              │
│ ─────────────────────────────────────────────────────────    │
│ Narretrieve Productions Ltd · Tree Lane, Langata District…   │
│ hello@narretrieve.com · narretrieve.com        Page 1/2*     │
│ STORIES FOR A BETTER WORLD (coral)                           │
└──────────────────────────────────────────────────────────────┘
* page number only when the document has more than one page
```

## Client-form variant

When an assignment PIN carries an uploaded client consent form, the output is:

1. **Pages 1–n:** the client's own PDF, untouched.
2. **Final page:** the branded signature page above, retitled **SIGNATURE PAGE — CLIENT CONSENT FORM**, with a note that it was completed with the Narretrieve Consent app, plus project details, participant details, bio photo, consent grid, signature, and timestamp.
3. Page numbers (`Page i/n`) are stamped across the combined document.

## Size control

- Bio photos are downscaled to ≤640 px and JPEG-compressed (q 0.72) before embedding — typical final PDF is 60–200 KB.
- Signatures are stored as cropped transparent PNGs at 2× resolution for crisp print.
- Standard fonts (no embedding) keep the base document under 10 KB before images.
