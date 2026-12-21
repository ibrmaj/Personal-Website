# IBRAHIM MCU workspace

Run `npm ci` and `npm run dev` from the project root.

Quick Connect plugs everything in. Manual Connect leaves the plugs loose. Click or tap a plug to toggle it, drag it into its socket to connect it, or drag it out to unplug it. Keyboard users can Tab to a plug and press Enter. USB and the monitor wire are enough to read the portfolio.

The five levers select portfolio modules. CONTRIBUTIONS opens Open Source Contributions at `#contributions`. Legacy `#hobbies` links redirect there. Resume loads the existing PDF in the monitor and provides an **Open in new tab** link for browsers with limited inline PDF support.

CONFIG VALUE shows the connected DIP bank's decimal value from 00 to 15. The bit weights are 8, 4, 2 and 1. Change the bits, then press Mystery to run the setting.

## Recovery

- **MCU Reset** reboots to About and keeps your wiring and DIP setting.
- **Restore connections** plugs everything in, resets DIP to 0000 and reboots to About.
- **View portfolio** restores the selected module. Settings also has a direct resume link and Diagnostics.
- **Reset workspace** clears saved wiring and returns to the startup choices.
- **Field Manual** has setup instructions, recovery help and three progressive hints.

## Easter eggs

| Easter egg | Activation |
|---|---|
| Binary joke | Set DIP to 0011 and press Mystery. The joke stays for ten seconds. Press Mystery again to restart the timer. |
| Logic analyser | Set DIP to 1100 and press Mystery. Use Run/Pause to control the GPIO, heartbeat, TX and IRQ traces. |
| Secret bootloader | Hold Mystery and press MCU Reset. You can also hold Mystery for three seconds, release, then press Reset within five seconds. For an untimed option, open Diagnostics and choose Arm alternate boot. Press Reset again to exit. |

## Validation

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e`. Playwright serves the production build locally. Set `PLAYWRIGHT_CHANNEL=msedge` to use installed Microsoft Edge.
