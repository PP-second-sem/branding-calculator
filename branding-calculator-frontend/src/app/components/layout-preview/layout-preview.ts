import { Component, Input, ElementRef, ViewChild, AfterViewChecked, OnChanges, SimpleChanges, } from '@angular/core';
import { Template, TextField } from '../../models/layout.model';
import { CommonModule } from '@angular/common';
import { QrCode } from '../qr-code/qr-code';
import type { QrCodeEntry } from '../../models/qr-code.model';

@Component({
  selector: 'app-layout-preview',
  imports: [CommonModule, QrCode],
  templateUrl: './layout-preview.html',
  styleUrl: './layout-preview.scss',
})
export class LayoutPreview implements AfterViewChecked {
  @ViewChild('fullNameBlock')
  public fullNameBlock?: ElementRef<HTMLElement>;

  private lastFullNameMeasurement?: { element: HTMLElement; key: string };
  private fullNameFontsReady?: Promise<FontFaceSet>;
  @Input() template!: Template;
  @Input() previewSource?: string;
  @ViewChild('image', { static: true })
  public image!: ElementRef<HTMLImageElement>;
  @ViewChild('preview', { static: true })
  public preview!: ElementRef<HTMLElement>;
  @ViewChild('recipientNameBlock')
  public recipientNameBlock?: ElementRef<HTMLElement>;

  private lastRecipientNameMeasurement?: { element: HTMLElement; key: string };
  private recipientNameFontsReady?: Promise<FontFaceSet>;
  @ViewChild('certificateTextBlock')
  public certificateTextBlock?: ElementRef<HTMLElement>;

  private lastCertificateTextMeasureKey = '';
  @Input() layoutName = '';
  @Input() fullName: string = '';
  @Input() recipientName: string = '';
  @Input() position: string = ''; 
  @Input() phone: string = ''; 
  @Input() certificateText: string = '';
  public diplomaTextLines: string[] = [];

  public certificateTextFontSize = 8;

  private readonly certificateTextMaxHeight = 90;
  private readonly certificateTextMinFontSize = 5;
  @Input() mobilePhone: string = ''; 
  @Input() email: string = '';
  @Input() address: string = '';  
  @Input() city = '';
  @Input() certificateYear = '';
  @Input() date = '';
  @Input() eventEndDate = '';
  @Input() qrCodeEntries: QrCodeEntry[] = [];
  @Input() showPhone = true;
  @Input() showAddress = true;
  @Input() eventType = '';
  @Input() eventShortDescription = '';
  @Input() eventDescription = '';
  @Input() eventPlace = '';
  @Input() eventDate = '';
  @Input() eventTime = '';
  @Input() eventAgeLimit = '';
  @Input() eventAdditionalInfo = '';
  @ViewChild('cityText') cityText?: ElementRef<HTMLElement>;
  @ViewChild('eventTitleBlock') private eventTitleBlock?: ElementRef<HTMLElement>;

  private lastEventTitleMeasurement?: { element: HTMLElement; key: string };
  private eventTitleFontsReady?: Promise<FontFaceSet>;

  @ViewChild('addressBlock') private addressBlock?: ElementRef<HTMLElement>;
  private lastAddressMeasurement?: {
    element: HTMLElement;
    value: string;
    layout: NonNullable<Template['addressLayout']>;
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['certificateText']) {
        this.updateDiplomaText();
    }
  }

  private updateDiplomaText(): void {
    const field = this.certificateTextField;

    if (!field || this.layoutName !== 'Дипломы') return;

    this.certificateTextFontSize = field.fontSize;

    const element = this.certificateTextBlock?.nativeElement;

    if (!element) {
        this.diplomaTextLines = [this.certificateText];
        return;
    }

    const measure = document.createElement('span');
    const styles = getComputedStyle(element);

    Object.assign(measure.style, {
        position: 'absolute',
        visibility: 'hidden',
        whiteSpace: 'nowrap',
        fontFamily: styles.fontFamily,
        fontWeight: String(field.fontWeight),
        fontSize: `${field.fontSize}px`,
        letterSpacing: styles.letterSpacing
    });

    document.body.appendChild(measure);

    const words = this.certificateText.trim().split(/\s+/).filter(Boolean);

    const shortWords = new Set([
        'в', 'во', 'на', 'к', 'ко', 'с', 'со', 'у', 'о', 'об',
        'от', 'до', 'за', 'из', 'по', 'при', 'для', 'и', 'а',
        'но', 'или', 'г.'
    ]);

    const makeLines = (fontSize: number): string[] => {
        measure.style.fontSize = `${fontSize}px`;

        const lines: string[] = [];
        let current = '';

        for (const word of words) {
            const candidate = current ? `${current} ${word}` : word;

            measure.textContent = candidate;

            if (measure.getBoundingClientRect().width <= field.width) {
                current = candidate;
                continue;
            }

            if (current) {
                const parts = current.split(' ');
                const lastWord = parts[parts.length - 1];

                if (shortWords.has(lastWord.toLowerCase())) {
                    parts.pop();
                    lines.push(parts.join(' '));
                    current = `${lastWord} ${word}`;
                } else {
                    lines.push(current);
                    current = word;
                }
            } else {
                current = word;
            }
        }

        if (current) lines.push(current);

        return lines;
    };

    let fontSize = field.fontSize;
    let lines = makeLines(fontSize);

    const lineHeight = parseFloat(styles.lineHeight) || fontSize * 1.2;

    while (
        lines.length * lineHeight > this.certificateTextMaxHeight &&
        fontSize > this.certificateTextMinFontSize
    ) {
        fontSize--;
        lines = makeLines(fontSize);
    }

    this.diplomaTextLines = lines;
    this.certificateTextFontSize = fontSize;

    measure.remove();
  }

  public get positionedQrCodes() {
    const positions = this.template.qrCodes ?? [];
    const entries = this.qrCodeEntries
      .filter(entry => entry.value.trim())
      .slice(0, positions.length);
    const firstPosition = positions.length - entries.length;

    return entries.map((entry, index) => ({
      ...entry,
      value: entry.value.trim(),
      ...positions[firstPosition + index],
    }));
  }

  ngAfterViewChecked(): void {
    this.adjustFullNameFontSize();
    this.adjustRecipientNameFontSize();
    this.adjustEventTitleFontSize();
    this.adjustAddressPosition();
  }


  public getDateLeft(): number {
    if (
      this.layoutName !== 'Бейджи' ||
      this.template.id !== 1 ||
      !this.cityField ||
      !this.dateField
    ) {
      return this.dateField?.x ?? 0;
    }

    const cityWidth = this.cityText?.nativeElement.offsetWidth ?? 0;
    const gap = 10;

    return Math.max(
      this.dateField.x,
      this.cityField.x + cityWidth + gap
    );
  }

  public get fullNameField(): TextField | undefined {
    return this.template.textFields.find(
        field => field.type === 'fullName'
    );
  };

  public get certificateTextField(): TextField | undefined {
    return this.template.textFields.find(
        field => field.type === 'certificateText'
    );
  };

  public get recipientNameField(): TextField | undefined {
    return this.template.textFields.find(
        field => field.type === 'recipientName'
    );
  };

  public get positionField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'position'
    );
  };

  public get phoneField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'phone'
    );
  }

  public get mobilePhoneField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'mobilePhone'
    );
  }

  public get emailField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'email'
    );
  }

  public get addressField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'address'
    );
  };

  public formatPresenterNameWithInitials(name: string): string {
    const parts = name.trim().split(/\s+/);

    if (parts.length < 2) {
      return name;
    }

    const surname = parts[0];
    const firstName = parts[1];
    const patronymic = parts[2];

    return `${surname} ${firstName[0].toUpperCase()}.${patronymic ? ` ${patronymic[0].toUpperCase()}.` : ''}`;
  }

  public get phoneIconLabel() {
    return this.template.icons?.phone?.label;
  }

  public get phoneIcon() {
    return this.template.icons?.phone;
  }

  public get addressIcon() {
    return this.template.icons?.address;
  }

  public formatBusinessCardAddress(): string {
    return this.address.replace(/(^|[\s,(])((?:г|ул|д|к|кв|стр|помещ|оф|мкр|наб|просп)\.)\s+(?=\S)/gi, '$1$2\u00a0');
  }

  public formatAddress(address: string): string[] {
    const words = address.trim().split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const nextLine = currentLine
          ? `${currentLine} ${word}`
          : word;

      if (nextLine.length <= 34) {
        currentLine = nextLine;
      } else {
          if (currentLine) {
            lines.push(currentLine);
          }

          currentLine = word;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }


    if (lines.length > 1 && /^(д\.?|кв\.?)\s/i.test(lines[lines.length - 1])) {
      const lastLine = lines[lines.length - 1];
      const previousLine = lines[lines.length - 2];

      if (`${previousLine} ${lastLine}`.length <= 42) {
          lines[lines.length - 2] = `${previousLine} ${lastLine}`;
          lines.pop();
      }
    }

    return lines;
  }

  public formatFullName(fullName: string): string[] {
    if (this.layoutName === 'Визитки') {
      const [surname, ...givenNames] = fullName.trim().split(/\s+/);
      return [surname, givenNames.join(' ')].filter(Boolean);
    }

    const limitedName = this.limitFullNameParts(fullName);
    const words = limitedName.split(/\s+/).filter(Boolean);

    if (words.length === 0) {
      return [];
    }

    if (this.layoutName === 'Бейджи' && (this.template.id === 2 || this.template.id === 3)) {
      const surname = (words[0] ?? '').slice(0, 20);
      const firstName = (words[1] ?? '').slice(0, 15);
      const patronymic = (words[2] ?? '').slice(0, 15);

      if (!firstName && !patronymic) {
        return [surname].filter(Boolean);
      }

      if (`${surname} ${firstName}`.length > 23) {
        return [surname, firstName, patronymic].filter(Boolean);
      }

      if (!patronymic) {
        return [surname, firstName].filter(Boolean);
      }

      return [`${surname} ${firstName}`, patronymic];
    }

    const isTargetBadge = this.layoutName === 'Бейджи' && this.template.id === 1;
    const surname = isTargetBadge ? words[0] : words[0].slice(0, 25);
    const firstName = isTargetBadge ? (words[1] ?? '') : (words[1] ?? '').slice(0, 20);
    const patronymic = isTargetBadge ? (words[2] ?? '') : (words[2] ?? '').slice(0, 20);

    if (this.layoutName === 'Бейджи' && this.template.id === 1) {
      return [
        surname,
        firstName,
        patronymic
      ].filter(Boolean);
    }

    if (this.layoutName === 'Дипломы') {
      if (!firstName && !patronymic) {
        return [surname];
      }

      if (!patronymic) {
        return [`${surname} ${firstName}`.trim()];
      }

      const firstLine = `${surname} ${firstName}`;

      if (firstLine.length > 15) {
        return [surname, firstName, patronymic];
      }

      return [firstLine, patronymic];
    }


    if ((this.layoutName === 'Бейджи' || this.layoutName === 'Дипломы') && this.template.splitPatronymic) {
      if (words.length < 3) {
        return [fullName];
      }

      return [`${surname} ${firstName}`, patronymic];
    }

    if (words.length <= 1) {
      return [surname];
    }

    if (!patronymic) {
      return [surname, firstName].filter(Boolean);
    }

    const secondLine = `${firstName} ${patronymic}`;

    if (secondLine.length <= 15) {
      return [surname, secondLine];
    }

    return [surname, `${firstName[0]}. ${patronymic[0]}.`];
  }


  public getShortFullNameLeft(): number {
    const field = this.fullNameField;

    if (!field) {
        return 0;
    }

    return field.x + field.width / 2;
  }

  public formatPosition(position: string): string {
    if (this.layoutName === 'Сертификаты') {
      return position.slice(0, 55);
    }

    return position;
  }

  public get cityField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'city'
    );
  }

  public get dateField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'date'
    );
  }

  public hasWrappedSurname(fullName: string): boolean {
    const surname = fullName.trim().split(/\s+/)[0] ?? '';

    return this.layoutName === 'Бейджи'
      && this.template.id === 1
      && surname.length > 16;
  }

  public hasWrappedPosition(position: string): boolean {
    return this.layoutName === 'Сертификаты'
      && position.trim().length > 0
      && position.trim().length > 20;
  }

  public limitFullNameParts(fullName: string): string {
    const [surname = '', firstName = '', patronymic = ''] =
      fullName.trim().split(/\s+/);

    const isTargetBadge =
      this.layoutName === 'Бейджи' &&
      this.template.id === 1;

    return [surname, firstName, patronymic]
      .filter(Boolean)
      .join(' ');
  }

  public getRecipientNameLines(fullName: string): string[] {
    if (this.layoutName !== 'Дипломы') {
      return this.formatFullName(fullName);
    }

    const words = this.limitFullNameParts(fullName)
      .split(/\s+/)
      .filter(Boolean);

    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine
        ? `${currentLine} ${word}`
        : word;

      if (candidate.length <= 15) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
        }

        currentLine = word;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  }

  public get eventTypeField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'eventTypeField'
    );
  }

  public get eventShortDescriptionField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'eventShortDescriptionField'
    );
  }

  public get eventDescriptionField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'eventDescriptionField'
    );
  }

  public get eventPlaceField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'eventPlaceField'
    );
  }

  public get eventDateField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'eventDateField'
    );
  }

  public get eventTimeField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'eventTimeField'
    );
  }

  public get eventAgeLimitField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'eventAgeLimitField'
    );
  }

  public get eventAdditionalInfoField(): TextField | undefined {
    return this.template.textFields.find(
      field => field.type === 'eventAdditionalInfoField'
    );
  }

  public formatPosterDateRange(start: string, end: string): string {
    const months = [
      'января', 'февраля', 'марта', 'апреля',
      'мая', 'июня', 'июля', 'августа',
      'сентября', 'октября', 'ноября', 'декабря'
    ];

    const parseDate = (value: string) => {
      const normalized = (value || '').trim().toLowerCase();

      const match = normalized.match(/^(\d{1,2})\s+([а-яё]+)$/i);

      if (!match) return null;

      const monthIndex = months.indexOf(match[2]);

      if (monthIndex === -1) return null;

      return {
        day: Number(match[1]),
        month: monthIndex,
        monthName: months[monthIndex]
      };
    };

    const startDate = parseDate(start);
    const endDate = parseDate(end);

    if (!startDate && !endDate) return '';

    if (!startDate) {
      return `${endDate!.day} ${endDate!.monthName}`;
    }

    if (!endDate) {
      return `${startDate.day} ${startDate.monthName}`;
    }

    if (startDate.month === endDate.month) {
      const monthSeparator = [2, 3].includes(this.template.id) ? ' ' : '\n';
      return `${startDate.day}-${endDate.day}${monthSeparator}${startDate.monthName}`;
    }

    return `${startDate.day} ${startDate.monthName}\n${endDate.day} ${endDate.monthName}`;
  }

  private adjustEventTitleFontSize(): void {
    const element = this.eventTitleBlock?.nativeElement;
    const field = this.eventShortDescriptionField;

    if (!element || !field) return;

    const key = [this.eventShortDescription, field.width, field.fontSize, field.fontWeight].join('|');
    const lastMeasurement = this.lastEventTitleMeasurement;
    if (lastMeasurement?.element === element && lastMeasurement.key === key) return;

    this.lastEventTitleMeasurement = { element, key };

    let fontSize = field.fontSize;
    const minFontSize = 7;
    const overflows = () => element.scrollWidth > element.clientWidth ||
      element.scrollHeight > element.clientHeight;

    element.style.fontSize = fontSize + 'px';
    while (fontSize > minFontSize && overflows()) {
      fontSize = Math.max(minFontSize, fontSize - 1);
      element.style.fontSize = fontSize + 'px';
    }

    const fonts = element.ownerDocument.fonts;
    if (fonts?.status === 'loading' && fonts.ready !== this.eventTitleFontsReady) {
      this.eventTitleFontsReady = fonts.ready;
      void this.eventTitleFontsReady.then(() => {
        if (this.eventTitleBlock?.nativeElement.isConnected) {
          this.lastEventTitleMeasurement = undefined;
          this.adjustEventTitleFontSize();
        }
      });
    }
  }

  private adjustAddressPosition(): void {
    const element = this.addressBlock?.nativeElement;
    const text = element?.firstElementChild;
    const field = this.addressField;
    const layout = this.template.addressLayout;
    if (!element || !text || !field || !layout) return;

    const lastMeasurement = this.lastAddressMeasurement;
    if (lastMeasurement?.element === element && lastMeasurement.value === this.address &&
        lastMeasurement.layout === layout) return;

    const measurement = { element, value: this.address, layout };
    this.lastAddressMeasurement = measurement;
    const positionAddress = () => {
      const wideClass = 'layout-preview__address-text--wide';
      const breakClass = 'layout-preview__address-text--break-all';

      element.classList.remove(wideClass, breakClass);
      element.style.removeProperty('width');
      element.style.removeProperty('left');
      element.style.setProperty('--address-height', `${layout.height}px`);

      if (text.scrollHeight > text.clientHeight) {
        element.classList.add(wideClass);
        element.style.width = `${layout.expandedWidth}px`;
        element.style.left = `${layout.expandedOffsetX ?? 0}px`;

        element.classList.toggle(breakClass, text.scrollHeight > text.clientHeight);
      }
      element.style.top = `${Math.min(0, layout.bottom - field.y - text.clientHeight)}px`;
    };

    positionAddress();

    const fonts = element.ownerDocument.fonts;
    if (fonts?.status === 'loading') {
      void fonts.ready.then(() => {
        if (element.isConnected && this.lastAddressMeasurement === measurement) {
          positionAddress();
        }
      });
    }
  }

  public adjustRecipientNameFontSize(): void {
    const element = this.recipientNameBlock?.nativeElement;
    const field = this.recipientNameField;

    if (!element || !field) return;

    const isTargetCertificate =
      this.layoutName === 'Сертификаты' && (this.template.id === 2 || this.template.id === 3);

    if (this.layoutName !== 'Дипломы' && !isTargetCertificate) {
      this.lastRecipientNameMeasurement = undefined;
      element.style.fontSize = `${field.fontSize}px`;
      return;
    }

    const width = isTargetCertificate ? element.clientWidth : field.width;
    if (width === 0) return;

    const key = [
      this.layoutName,
      this.template.id,
      this.recipientName,
      width,
      field.fontSize,
      field.fontWeight
    ].join('|');

    const lastMeasurement = this.lastRecipientNameMeasurement;
    if (lastMeasurement?.element === element && lastMeasurement.key === key) return;

    this.lastRecipientNameMeasurement = { element, key };

    let fontSize = field.fontSize;
    const minFontSize = isTargetCertificate ? 1 : 7;
    let fits: () => boolean;
    if (isTargetCertificate) {
      const text = element.ownerDocument.createRange();
      text.selectNodeContents(element);
      const availableWidth = element.getBoundingClientRect().width;
      fits = () => text.getBoundingClientRect().width <= availableWidth;
    } else {
      const lines = Array.from(element.children);
      fits = () => lines.every(line => line.scrollWidth <= line.clientWidth + 1);
    }

    element.style.fontSize = `${fontSize}px`;
    while (!fits() && fontSize > minFontSize) {
      fontSize = Math.max(minFontSize, fontSize - 1);
      element.style.fontSize = `${fontSize}px`;
    }

    const fonts = element.ownerDocument.fonts;
    if (isTargetCertificate && fonts?.status === 'loading' && fonts.ready !== this.recipientNameFontsReady) {
      this.recipientNameFontsReady = fonts.ready;
      void this.recipientNameFontsReady.then(() => {
        if (this.layoutName === 'Сертификаты' && this.recipientNameBlock?.nativeElement.isConnected) {
          this.lastRecipientNameMeasurement = undefined;
          this.adjustRecipientNameFontSize();
        }
      });
    }
  }

  private adjustFullNameFontSize(): void {
    const element = this.fullNameBlock?.nativeElement;
    const field = this.fullNameField;

    if (!element || !field) return;

    const isBusinessCard = this.layoutName === 'Визитки';
    const isTargetBadge = this.layoutName === 'Бейджи' && this.template.id === 1;

    if (!isBusinessCard && !isTargetBadge) {
      this.lastFullNameMeasurement = undefined;
      element.style.fontSize = `${field.fontSize}px`;
      return;
    }

    const key = [
      this.layoutName,
      this.template.id,
      this.fullName,
      field.width,
      field.fontSize,
      field.fontWeight
    ].join('|');

    const lastMeasurement = this.lastFullNameMeasurement;
    if (lastMeasurement?.element === element && lastMeasurement.key === key) return;

    this.lastFullNameMeasurement = { element, key };

    let fontSize = field.fontSize;
    const minFontSize = isBusinessCard ? 1 : 7;
    const step = 1;

    element.style.fontSize = `${fontSize}px`;

    const lines = Array.from(element.children) as HTMLElement[];

    const fits = () => lines.every(
      line => line.scrollWidth <= line.clientWidth + 1
    );

    while (!fits() && fontSize > minFontSize) {
      fontSize = Math.max(minFontSize, fontSize - step);
      element.style.fontSize = `${fontSize}px`;
    }

    const fonts = element.ownerDocument.fonts;
    if (isBusinessCard && fonts?.status === 'loading' && fonts.ready !== this.fullNameFontsReady) {
      this.fullNameFontsReady = fonts.ready;
      void this.fullNameFontsReady.then(() => {
        if (this.layoutName === 'Визитки' && this.fullNameBlock?.nativeElement.isConnected) {
          this.lastFullNameMeasurement = undefined;
          this.adjustFullNameFontSize();
        }
      });
    }
  }
}

