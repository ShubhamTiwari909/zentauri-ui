---
title: Run your first React export
description: Edit the Product card sample and run it as a standalone React and Tailwind app.
---

Open the **Product card** sample, change its headline, and export a React project that includes its image as a separate file.

## Edit the sample

1. [Run the editor](/getting-started/#run-the-editor) and choose **Product card** from **Samples**.
2. Select the **Title** layer. In the inspector, change **Trail Runner 3** to **Trail Runner Pro**.
3. Press **Play** and watch the card rise and the price badge settle. Use **Save** to keep an editable project file if you want to revisit this version.

## Download the React project

1. Open **Export** and choose **React** for Framework, **Tailwind v4** for Styling, **Motion** for Engine, and **TypeScript** for Language.
2. Under **Images**, choose **Separate assets**. Confirm `public/assets/motion-studio-product-card/photo.svg` appears in the file list. You’ll see the image when you run the exported app.
3. Choose **Download ZIP**. Extract it, then open a terminal in `product-card-react-tailwind-motion-ts`, the folder that contains `package.json`.

## Run and check the export

```bash
npm install
npm run dev
```

Open the local URL Vite prints. Check that the headline says **Trail Runner Pro**, the shoe image loads, and the card animates on page load. Reload to replay it. If your system requests reduced motion, the card should render at its finished state.

Run `npm run build` to type-check and produce the production site in `dist/`.

## Bring it into an existing React app

Use the generated README to find the component files and exact runtime dependency. Copy the component and its image files together, keeping the asset paths intact. Include the component files in your app's Tailwind v4 source scanning. Render the component where the animation belongs.

Keep the saved `.motionstudio.json` as your editable project. If the card changes, open that file in Studio and export again. See [Exporting](/guides/exporting/) for other frameworks, styling modes, and animation engines.
