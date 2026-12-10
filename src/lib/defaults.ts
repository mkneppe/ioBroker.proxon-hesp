/**
 * Default mappings that were added after the first release of the English IDs (0.6.0).
 * New installations get them from io-package.json (native.mappings), existing installations once via the
 * migration in main.ts. Both lists must contain the same entries (checked by a test).
 */

type Val = number | string | undefined;

/** Fields of a mapping that identify it */
export type MappingKey = Record<'module' | 'register' | 'index', Val> &
    Record<'kind' | 'name', string> &
    Partial<Record<'bit', Val>>;

/** Default mapping as stored in io-package.json */
export type DefaultMapping = Record<'module' | 'register' | 'index' | 'factor' | 'bit', number> &
    Record<'name' | 'unit' | 'ignore' | 'min' | 'max' | 'states', string> &
    Record<'kind', 'R' | 'W'> &
    Record<'type', 'uint32'> &
    Record<'history', boolean>;

/**
 * Default mapping of a single bit of an uint32 value (as stored in io-package.json)
 *
 * @param module bus address
 * @param kind R = response, W = write telegram
 * @param register data point
 * @param bit bit number (0 = LSB)
 * @param name state ID below the module folder
 */
function flag(module: number, kind: 'R' | 'W', register: number, bit: number, name: string): DefaultMapping {
    return {
        module,
        kind,
        register,
        index: 0,
        name,
        unit: '',
        type: 'uint32',
        factor: 1,
        history: false,
        bit,
        ignore: '',
        min: '',
        max: '',
        states: '',
    };
}

/**
 * Added in 0.7.0, all from telegrams that are on the bus anyway (no additional queries):
 * - 0x0208 (520) bit 28: brackets the defrost cycle (set ~15 s before 0x006C bit 7, cleared ~100 s after); not the "MV-Abtau" valve itself, that is 0x006C bit 7 (operation.valveDefrostIndicator)
 * - 0x0208 (520) bit 25: running fan level raised above the requested one by the controller (supply air temperature T1)
 * - 0x006C (108) bit 8: preheater on
 * - 0x01F8 (504), written by the central control unit: bit 10 level 2 because of low humidity, bit 9 level 4 because of CO2
 */
export const MAPPINGS_070: DefaultMapping[] = [
    flag(2, 'R', 520, 28, 'operation.defrostActive'),
    flag(2, 'R', 108, 8, 'operation.preheaterActive'),
    flag(2, 'R', 520, 25, 'fans.levelRaisedByController'),
    flag(2, 'W', 504, 10, 'fans.reductionLowHumidity'),
    flag(2, 'W', 504, 9, 'fans.boostCo2'),
];

const same = (a: Val, b: Val): boolean => String(a ?? '') === String(b ?? '');

/**
 * Returns the entries of `defaults` that are missing in `current`. An entry counts as present if a mapping
 * of the same module has the same name or reads the same bit (module, kind, register, index, bit).
 *
 * @param current configured mappings
 * @param defaults default mappings to add
 */
export function missingMappings<T extends MappingKey>(current: MappingKey[], defaults: T[]): T[] {
    return defaults.filter(
        d =>
            !current.some(
                m =>
                    m &&
                    same(m.module, d.module) &&
                    (m.name === d.name ||
                        (m.kind === d.kind &&
                            same(m.register, d.register) &&
                            same(m.index, d.index) &&
                            same(m.bit, d.bit))),
            ),
    );
}
