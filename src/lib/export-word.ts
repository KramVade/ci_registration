import {
  AlignmentType,
  ColumnBreak,
  Document,
  Footer,
  Header,
  HorizontalPositionRelativeFrom,
  ImageRun,
  LineRuleType,
  Packer,
  Paragraph,
  PageBreak,
  SectionType,
  TextRun,
  TextWrappingType,
  VerticalPositionRelativeFrom,
} from "docx";

export type NameList = {
  title: string;
  names: string[];
};

async function fetchLetterhead(path: string): Promise<Uint8Array> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Letterhead image not found at "${path}" (${response.status}).`);
  }

  return new Uint8Array(await response.arrayBuffer());
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportNameListsToWord(
  lists: NameList[],
  filename: string,
  headerPath = "/Letterhead/header.png",
  footerPath = "/Letterhead/footer.png"
): Promise<void> {
  const [headerImage, footerImage] = await Promise.all([
    fetchLetterhead(headerPath),
    fetchLetterhead(footerPath),
  ]);

  const header = new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new ImageRun({
            data: headerImage,
            transformation: { width: 600, height: 111 },
            type: "png",
          }),
        ],
      }),
    ],
  });

  const footer = new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new ImageRun({
            data: footerImage,
            transformation: { width: 600, height: 91 },
            type: "png",
          }),
        ],
      }),
    ],
  });

  const children: Paragraph[] = [];

  for (const [listIndex, list] of lists.entries()) {
    if (listIndex > 0) {
      children.push(new Paragraph({ text: "", pageBreakBefore: true }));
    }

    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 300 },
        children: [
          new TextRun({
            text: list.title,
            bold: true,
            size: 32,
          }),
        ],
      })
    );

    for (const name of list.names) {
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: name, size: 24 })],
        })
      );
    }
  }

  const document = new Document({
    sections: [
      {
        headers: { default: header },
        footers: { default: footer },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(document);
  downloadBlob(blob, filename);
}

export async function exportFamilyListsToWord(
  lists: NameList[],
  filename: string,
  headerPath = "/Letterhead/header.png",
  footerPath = "/Letterhead/footer.png"
): Promise<void> {
  const [headerImage, footerImage] = await Promise.all([
    fetchLetterhead(headerPath),
    fetchLetterhead(footerPath),
  ]);

  const imageFloatingPosition = (
    leftOffsetInches: number,
    topOffsetInches: number
  ) => ({
    horizontalPosition: {
      relative: HorizontalPositionRelativeFrom.PAGE,
      offset: Math.round(leftOffsetInches * 914400),
    },
    verticalPosition: {
      relative: VerticalPositionRelativeFrom.PAGE,
      offset: Math.round(topOffsetInches * 914400),
    },
    allowOverlap: true,
    behindDocument: true,
    wrap: { type: TextWrappingType.NONE },
  });

  const header = new Header({
    children: [
      new Paragraph({
        children: [
          new ImageRun({
            data: headerImage,
            transformation: { width: 752.64, height: 122.88 },
            type: "png",
            floating: imageFloatingPosition(0.39, 0.23),
          }),
        ],
      }),
    ],
  });

  const footer = new Footer({
    children: [
      new Paragraph({
        children: [
          new ImageRun({
            data: footerImage,
            transformation: { width: 797.76, height: 111.36 },
            type: "png",
            floating: imageFloatingPosition(0.02, 11.8),
          }),
        ],
      }),
    ],
  });

  const pageProperties = {
    page: {
      size: {
        width: 12240,
        height: 18720,
        orientation: "portrait" as const,
      },
      margin: {
        top: 2477,
        bottom: 1901,
        left: 1800,
        right: 1800,
        header: 0,
        footer: 0,
      },
    },
  };

  const nameParagraph = (name: string, number: number) =>
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: {
        after: 200,
        line: 276,
        lineRule: LineRuleType.AUTO,
      },
      indent: {
        left: 720,
        hanging: 360,
      },
      leftTabStop: 720,
      keepLines: true,
      children: [
        new TextRun({
          text: `${number}.`,
          font: "Arial",
          size: 32,
        }),
        new TextRun({
          text: "\t",
        }),
        new TextRun({
          text: name,
          font: "Arial",
          size: 32,
        }),
      ],
    });

  const sections = [];

  for (const [listIndex, list] of lists.entries()) {
    sections.push({
      properties: {
        ...pageProperties,
        type: listIndex === 0 ? undefined : SectionType.NEXT_PAGE,
        column: { count: 1, equalWidth: true, separate: false },
      },
      headers: { default: header },
      footers: { default: footer },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 700 },
          children: [
            new TextRun({
              text: list.title,
              font: "Arial",
              bold: true,
              size: 40,
            }),
          ],
        }),
      ],
    });

    const leftCount =
      list.names.length <= 16
        ? Math.min(list.names.length, Math.max(5, Math.ceil(list.names.length / 2)))
        : Math.min(list.names.length, 24);

    const nameChildren: Paragraph[] = [];

    if (list.names.length <= 16) {
      list.names.slice(0, leftCount).forEach((name, index) => {
        nameChildren.push(nameParagraph(name, index + 1));
      });

      if (list.names.length > leftCount) {
        nameChildren.push(new Paragraph({ children: [new ColumnBreak()] }));
        list.names.slice(leftCount).forEach((name, index) => {
          nameChildren.push(nameParagraph(name, leftCount + index + 1));
        });
      }
    } else {
      for (let pageStart = 0; pageStart < list.names.length; pageStart += 48) {
        const pageNames = list.names.slice(pageStart, pageStart + 48);
        const pageLeftCount = Math.min(24, pageNames.length);

        pageNames.slice(0, pageLeftCount).forEach((name, index) => {
          nameChildren.push(nameParagraph(name, pageStart + index + 1));
        });

        if (pageNames.length > pageLeftCount) {
          nameChildren.push(new Paragraph({ children: [new ColumnBreak()] }));
          pageNames.slice(pageLeftCount).forEach((name, index) => {
            nameChildren.push(nameParagraph(name, pageStart + pageLeftCount + index + 1));
          });
        }

        if (pageStart + 48 < list.names.length) {
          nameChildren.push(new Paragraph({ children: [new PageBreak()] }));
        }
      }
    }

    sections.push({
      properties: {
        ...pageProperties,
        type: SectionType.CONTINUOUS,
        column: {
          count: 2,
          equalWidth: true,
          space: 245,
          separate: false,
        },
      },
      headers: { default: header },
      footers: { default: footer },
      children: nameChildren,
    });
  }

  const document = new Document({ sections });

  const blob = await Packer.toBlob(document);
  downloadBlob(blob, filename);
}
