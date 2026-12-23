// Keep the fallback icons available even when third-party image hosts are down.
const icon = path => 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="#68778e" stroke-width="2"><path d="${path}"/></svg>`
)
export const assets = {
    logo: icon('M4 12h24L24 4H8zM6 12v16h20V12M13 28V18h6v10'),
    profile: icon('M10 10a6 6 0 1 0 12 0a6 6 0 1 0-12 0M5 29a11 10 0 0 1 22 0'),
    upload: icon('M16 22V4m-7 7 7-7 7 7M4 21v6h24v-6'),
    device: icon('M3 5h26v18H3zM16 23v5m-7 0h14'),
}
