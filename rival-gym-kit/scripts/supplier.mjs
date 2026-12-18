// Shared facts for the supplier order forms / tech packs (Dec 2026 order, confirmed invoice CC2026032).
// Supplier documents carry no prices, costs or client contact details.
import { ORDER, SIZES } from './order.mjs';

export { ORDER, SIZES };
export const DATE = '18 December 2026';
export const REV = { fw: 'B', tee: 'A' }; // fightwear Rev B: shorts moved to the 6" NON VELCRO SHORTER CUT
export const REF_FW = 'RVL-2026-12-FW'; // fightwear supplier: rashguard + MMA shorts
export const REF_TEE = 'RVL-2026-12-TEE'; // tee supplier
export const RED = '#C10212', WHITE = '#F4F4F2', BASE = '#171717';
export const FW_STYLES = [
  { code: 'RVL-RG-BLK', key: 'rashguard', name: 'Rashguard', template: 'Your standard short-sleeve rashguard (our Legacy rashguard)', colour: 'Black · red pattern · red/white oval', ...ORDER.rashguard },
  { code: 'RVL-MS-BLK', key: 'shorts', name: 'MMA shorts', template: 'NON VELCRO SHORTER CUT (6" inseam), add straight side slits', colour: 'Black · red pattern · red/white oval', ...ORDER.shorts },
];
export const TEE_STYLE = { code: 'RVL-TEE-BLK', name: 'Training tee', colour: 'Black tee · white print', ...ORDER.tee };
// tee prints: one size for all sizes; positions from the approved mockup
export const TEE_PRINT = {
  front: { name: 'Front-Chest', label: 'Front chest: Rival Gym oval', w: 30, pos: 'Front, centred on CF, top of print 8 cm below the front neck seam' },
  back: { name: 'Back-Neck', label: 'Back neck: Rival oval × CAGECRAFT', w: 11.5, pos: 'Back, centred on CB, top of print 4 cm below the back neck seam' },
};
export const DISPATCH = 'Dispatch within 25 days of artwork sign-off';
