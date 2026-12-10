/** @type {import('tailwindcss').Config} */
export default {
  content: ["./frontend/index.html", "./frontend/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        condition: {
          green: "#16a34a",
          yellow: "#ca8a04",
          red: "#dc2626",
        },
        // Steel-grey neutrals: the general ink/paper ramp for the whole app.
        field: {
          50: "#F5F7FA",
          100: "#E9EDF2",
          200: "#D5DCE5",
          300: "#B5C0CE",
          400: "#8794A6",
          500: "#5F6B7C",
          600: "#4A5566",
          700: "#384150",
          800: "#262D38",
          900: "#181D25",
          950: "#0F1218",
        },
        // Infantry blue: header band and primary actions. 400 is the light blue
        // of the infantry cord.
        inf: {
          50: "#EEF4FB",
          100: "#DCE8F6",
          200: "#B9D1EE",
          300: "#93B8E4",
          400: "#6FA4DC",
          500: "#2F6DB5",
          600: "#1F5A9E",
          700: "#1A4A84",
          800: "#143A68",
          900: "#0E2B4E",
        },
        // Cartridge brass: focus, active tab, the one accent.
        brass: {
          200: "#EFDDA8",
          300: "#E3C778",
          400: "#D1AE52",
          500: "#B48A2C",
          600: "#94701F",
          700: "#73561A",
        },
        // Gold: Honor Guard members (blue is now the house color).
        honor: {
          50: "#FBF6E6",
          100: "#F5EACB",
          300: "#DDBF6A",
          700: "#7A5A12",
          800: "#634810",
          900: "#4D380C",
        },
      },
      fontFamily: {
        sans: ['"Public Sans"', "system-ui", "sans-serif"],
        stencil: ['"Allerta Stencil"', '"Public Sans"', "sans-serif"],
      },
      borderRadius: {
        md: "3px",
        lg: "4px",
      },
    },
  },
  plugins: [],
};
