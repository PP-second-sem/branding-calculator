import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ConstructorPage } from './constructor-page';

describe('ConstructorPage', () => {
  let component: ConstructorPage;
  let fixture: ComponentFixture<ConstructorPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConstructorPage],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ConstructorPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('switches the wording without replacing the selected certificate', () => {
    const screen: HTMLElement = fixture.nativeElement;
    const categories = Array.from(screen.querySelectorAll<HTMLButtonElement>('.constructor__layout'));
    categories.find(button => button.textContent.includes('Сертификаты'))!.click();
    fixture.detectChanges();

    const tabs = Array.from(screen.querySelectorAll<HTMLButtonElement>('.data-tabs__tab'));
    tabs.find(button => button.textContent.trim() === 'Текст')!.click();
    fixture.detectChanges();

    const selected = component.selectedTemplate;
    const previews = screen.querySelectorAll('.template-list__item').length;
    const preview = screen.querySelector<HTMLImageElement>('.layout-preview__image')!;
    const [awarded, confirms] = screen.querySelectorAll<HTMLButtonElement>('.data-tabs__wording-button');
    const text = screen.querySelector<HTMLInputElement>('.data-tabs__field--full-width input')!;
    expect(awarded.getAttribute('aria-pressed')).toBe('true');
    expect(text.placeholder).toBe('За победу в номинации «Лучший проект года»');

    confirms.click();
    fixture.detectChanges();

    expect(preview.getAttribute('src')).toBe('certificate_1_trusted.svg');
    expect(confirms.getAttribute('aria-pressed')).toBe('true');
    expect(text.placeholder).toBe('принял участие в конкурсе «Лучший проект года»');
    expect(component.selectedTemplate).toBe(selected);
    expect(screen.querySelectorAll('.template-list__item').length).toBe(previews);

    awarded.click();
    fixture.detectChanges();

    expect(preview.getAttribute('src')).toBe('certificate_1.svg');
    expect(text.placeholder).toBe('За победу в номинации «Лучший проект года»');
    expect(component.selectedTemplate).toBe(selected);
  });

  it('keeps certificate data and edit history when changing templates', () => {
    const screen: HTMLElement = fixture.nativeElement;
    component.layouts = structuredClone(component.layouts);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const chooseCategory = (icon: string) => {
      screen.querySelector(`img[src="${icon}"]`)!.closest('button')!.click();
      fixture.detectChanges();
    };
    const chooseTab = (name: string) => {
      const tabs = Array.from(screen.querySelectorAll<HTMLButtonElement>('.data-tabs__tab'));
      tabs.find(button => button.textContent.trim() === name)!.click();
      fixture.detectChanges();
    };
    const field = (placeholder: string) =>
      screen.querySelector<HTMLInputElement>(`input[placeholder="${placeholder}"]`)!;
    const enter = (placeholder: string, value: string) => {
      const input = field(placeholder);
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };

    const recipient = 'Иванову Ивану Ивановичу';
    const presenter = 'Иванов Иван Иванович';
    const role = 'Должность вручающего';
    const text = 'За победу в номинации «Лучший проект года»';
    const participationText = 'принял участие в конкурсе «Лучший проект года»';
    const city = 'г. Салехард';
    const year = '2026';
    const certificates = component.layouts.find(layout => layout.name === 'Сертификаты')!;
    certificates.templates[0].data = { fullName: '', position: '', city: 'г. Салехард, 2026' };

    chooseCategory('certificates.svg');
    const templates = screen.querySelectorAll<HTMLButtonElement>('.template-list__item');
    enter(recipient, 'Петрову Петру Петровичу');
    enter(presenter, 'Иванов Иван Иванович');
    enter(role, 'Директор');
    chooseTab('Место и дата');
    expect(field(city).value).toBe('г. Салехард');
    expect(field(city).maxLength).toBe(30);
    expect(field(year).value).toBe('2026');
    enter(year, 'год 2027');
    expect(field(year).value).toBe('2027');
    chooseTab('Текст');
    enter(text, 'За победу');

    templates[1].click();
    fixture.detectChanges();
    expect(field(participationText).value).toBe('За победу');
    enter(participationText, 'За первое место');
    chooseTab('ФИО и должность');
    enter(recipient, 'Сидорову Сергею Сергеевичу');

    templates[0].click();
    fixture.detectChanges();
    expect(field(recipient).value).toBe('Сидорову Сергею Сергеевичу');
    expect(field(presenter).value).toBe('Иванов Иван Иванович');
    expect(field(role).value).toBe('Директор');

    const [undo, redo] = screen.querySelectorAll<HTMLButtonElement>('.constructor__action-button');
    undo.click();
    fixture.detectChanges();
    expect(field(recipient).value).toBe('Петрову Петру Петровичу');
    undo.click();
    fixture.detectChanges();
    chooseTab('Текст');
    expect(field(text).value).toBe('За победу');

    templates[3].click();
    fixture.detectChanges();
    redo.click();
    fixture.detectChanges();
    expect(field(text).value).toBe('За первое место');

    chooseCategory('badgeIcon.svg');
    chooseCategory('certificates.svg');
    expect(field(recipient).value).toBe('Петрову Петру Петровичу');
    chooseTab('Место и дата');
    expect(field(city).value).toBe('г. Салехард');
    expect(field(year).value).toBe('2027');
    expect(screen.querySelector('.layout-preview__certificate-year')?.textContent?.trim()).toBe('2027');
  });

  it('uses one badge date format at a time and restores it from edit history', () => {
    const screen: HTMLElement = fixture.nativeElement;
    component.layouts = structuredClone(component.layouts);
    fixture.detectChanges();

    screen.querySelector('img[src="badgeIcon.svg"]')!.closest('button')!.click();
    fixture.detectChanges();
    const tabs = Array.from(screen.querySelectorAll<HTMLButtonElement>('.data-tabs__tab'));
    tabs.find(button => button.textContent.trim() === 'Место и дата')!.click();
    fixture.detectChanges();

    const numeric = screen.querySelector<HTMLInputElement>('input[placeholder="01.02.2002"]')!;
    const text = screen.querySelector<HTMLInputElement>('input[placeholder="01 февраля 2002"]')!;
    const preview = screen.querySelector('.layout-preview__date')!;
    const enter = (input: HTMLInputElement, value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };

    expect(numeric.disabled).toBe(false);
    expect(text.disabled).toBe(false);

    enter(numeric, '0');
    expect(text.disabled).toBe(true);
    enter(numeric, '01.02.2002');
    expect(preview.textContent?.trim()).toBe('01.02.2002');

    enter(numeric, '');
    expect(text.disabled).toBe(false);
    enter(text, '01');
    expect(numeric.disabled).toBe(true);
    enter(text, '01 февраля 2002');
    expect(preview.textContent?.trim()).toBe('01 февраля 2002');

    const [undo, redo] = screen.querySelectorAll<HTMLButtonElement>('.constructor__action-button');
    undo.click();
    fixture.detectChanges();
    expect(text.value).toBe('01');
    expect(numeric.disabled).toBe(true);

    redo.click();
    fixture.detectChanges();
    expect(text.value).toBe('01 февраля 2002');
    expect(numeric.disabled).toBe(true);

    enter(text, '');
    expect(numeric.disabled).toBe(false);
    expect(preview.textContent?.trim()).toBe('');
  });

  it('keeps poster dates and their edit history when changing templates', () => {
    const screen: HTMLElement = fixture.nativeElement;
    component.layouts = structuredClone(component.layouts);
    fixture.detectChanges();

    const posterCategory = screen.querySelector<HTMLImageElement>('img[src="posterIcon.svg"]')!;
    posterCategory.closest('button')!.click();
    fixture.detectChanges();

    const tabs = Array.from(screen.querySelectorAll<HTMLButtonElement>('.data-tabs__tab'));
    tabs.find(button => button.textContent.trim() === 'Место и время')!.click();
    fixture.detectChanges();

    const templates = screen.querySelectorAll<HTMLButtonElement>('.template-list__item');
    const endDate = () => screen.querySelector<HTMLInputElement>('input[placeholder="27.09"]')!;
    const enterEndDate = (value: string) => {
      const input = endDate();
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };

    enterEndDate('24.09');
    templates[1].click();
    fixture.detectChanges();
    expect(endDate().value).toBe('24 сентября');

    enterEndDate('30.09');
    templates[0].click();
    fixture.detectChanges();
    expect(endDate().value).toBe('30 сентября');
    expect(screen.querySelector('.layout-preview__event-date')!.textContent).toContain('30 сентября');

    const [undoButton, redoButton] = screen.querySelectorAll<HTMLButtonElement>('.constructor__action-button');
    undoButton.click();
    fixture.detectChanges();
    expect(endDate().value).toBe('24 сентября');

    templates[2].click();
    fixture.detectChanges();
    redoButton.click();
    fixture.detectChanges();
    expect(endDate().value).toBe('30 сентября');
  });
});
