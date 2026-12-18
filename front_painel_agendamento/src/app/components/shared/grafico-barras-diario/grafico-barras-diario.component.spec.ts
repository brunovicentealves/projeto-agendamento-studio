import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GraficoBarrasDiarioComponent, PontoDiario } from './grafico-barras-diario.component';

describe('GraficoBarrasDiarioComponent', () => {
  let fixture: ComponentFixture<GraficoBarrasDiarioComponent>;

  const pontos: PontoDiario[] = [
    { data: '2026-12-01', valor: 0 },
    { data: '2026-12-02', valor: 3 },
    { data: '2026-12-03', valor: 1 }
  ];

  const elemento = (): HTMLElement => {
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ declarations: [GraficoBarrasDiarioComponent] });
    fixture = TestBed.createComponent(GraficoBarrasDiarioComponent);
    fixture.componentRef.setInput('pontos', pontos);
    fixture.componentRef.setInput('descreverValor', (v: number) => `${v} ${v === 1 ? 'cancelamento' : 'cancelamentos'}`);
    fixture.componentRef.setInput('cor', 'grafico-cancelamentos');
  });

  it('desenha uma coluna por dia e barra só nos dias com valor, na altura proporcional ao topo do eixo', () => {
    expect(elemento().querySelectorAll('.grafico-coluna').length).toBe(3);
    expect(elemento().querySelector('[data-dia="2026-12-01"] .grafico-barra')).toBeNull();
    const barra = elemento().querySelector('[data-dia="2026-12-02"] .grafico-barra') as HTMLElement;
    expect(barra.style.height).toBe('75%'); // 3 de 4
    expect(Array.from(elemento().querySelectorAll('.grafico-eixo span')).map(s => s.textContent)).toEqual(['4', '2', '0']);
  });

  it('mostra dia e valor ao passar o mouse, com singular e plural', () => {
    elemento().querySelector('[data-dia="2026-12-02"]')!.dispatchEvent(new Event('mouseenter'));
    expect(elemento().querySelector('.grafico-dica')?.textContent?.trim()).toBe('02/12: 3 cancelamentos');

    elemento().querySelector('[data-dia="2026-12-03"]')!.dispatchEvent(new Event('mouseenter'));
    expect(elemento().querySelector('.grafico-dica')?.textContent?.trim()).toBe('03/12: 1 cancelamento');

    elemento().querySelector('.grafico-area')!.dispatchEvent(new Event('mouseleave'));
    expect(elemento().querySelector('.grafico-dica')).toBeNull();
  });

  it('eixo usa rótulos curtos para valores grandes', () => {
    fixture.componentRef.setInput('pontos', [{ data: '2026-12-01', valor: 1300 }]);
    expect(Array.from(elemento().querySelectorAll('.grafico-eixo span')).map(s => s.textContent)).toEqual(['2\u00a0mil', '1\u00a0mil', '0']);
  });

  it('descreve o total para leitores de tela', () => {
    expect(elemento().querySelector('.grafico')?.getAttribute('aria-label')).toBe('Gráfico por dia: 4 cancelamentos no mês');
  });
});
