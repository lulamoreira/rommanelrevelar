import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CamposRecursos } from "@/components/admin/CamposRecursos";
import { CONFIG_PADRAO } from "@/lib/config-dinamica";

afterEach(cleanup);

describe("tempo do aviso de pose no admin", () => {
  it("mostra o padrão de 3s e edita Revele-se, Cabine e Timer", () => {
    const onChange = vi.fn();
    render(<CamposRecursos geral={CONFIG_PADRAO.recursos} onChangeGeral={onChange} />);
    const revele = screen.getByLabelText("Aviso Revele-se (segundos)");
    const cabine = screen.getByLabelText("Aviso Cabine (segundos)");
    const timer = screen.getByLabelText("Aviso Timer (segundos)");
    expect(revele).toHaveValue(3);
    expect(cabine).toHaveValue(3);
    expect(timer).toHaveValue(3);
    expect(screen.getAllByText("Tempo para ler o aviso de pose antes da contagem")).toHaveLength(3);

    fireEvent.change(revele, { target: { value: "4" } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({
      revele_se: expect.objectContaining({ aviso_segundos: 4 }),
    }));
    fireEvent.change(cabine, { target: { value: "2" } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({
      cabine: expect.objectContaining({ aviso_segundos: 2 }),
    }));
    fireEvent.change(timer, { target: { value: "6" } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({
      timer: expect.objectContaining({ aviso_segundos: 6 }),
    }));
  });
});
