/** @type {import('tailwindcss').Config} */
module.exports = {
	darkMode: ['class'],
	content: [
		'./pages/**/*.{ts,tsx}',
		'./components/**/*.{ts,tsx}',
		'./app/**/*.{ts,tsx}',
		'./src/**/*.{ts,tsx}',
	],
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px',
			},
		},
		extend: {
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))',
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))',
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))',
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))',
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))',
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))',
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))',
				},
				// SEB Semantic Colors
				brand: {
					primary: '#003824', // SEB Green 27 (Dark Green)
					secondary: '#027839', // SEB Green 23 (Medium Green - for hover states etc)
					accent: '#60CD18', // SEB Green (Lime, for accents)
				},
				neutral: {
					L1: {
						'01': 'var(--seb-l1-01)',
						'02': 'var(--seb-l1-02)',
					},
					L2: {
						'01': 'var(--seb-l2-01)',
						'02': 'var(--seb-l2-02)',
					},
					L3: {
						'01': 'var(--seb-l3-01)',
						'02': 'var(--seb-l3-02)',
						'03': 'var(--seb-l3-03)',
					},
				},
				status: {
					positive: '#027839', // Green 23
					warning: '#8F530A', // Orange 18
					critical: '#B92F13', // Red 16
					info: '#005FB3', // Blue 17
				},
			},
			fontFamily: {
				sans: ['SEB Sans', 'Inter', 'sans-serif'],
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)',
				seb: '4px', // Standard SEB radius.s
			},
			boxShadow: {
				'seb-xs': '0 1px 2px 0 rgba(10, 11, 10, 0.05)',
				'seb-s': '0 1px 2px 0 rgba(10, 11, 10, 0.10), 0 1px 3px 0 rgba(10, 11, 10, 0.06)',
				'seb-m': '0 2px 4px -2px rgba(10, 11, 10, 0.10), 0 4px 8px -2px rgba(10, 11, 10, 0.06)',
				'seb-l': '0 4px 6px -2px rgba(10, 11, 10, 0.08), 0 12px 16px -4px rgba(10, 11, 10, 0.03)',
			},
			keyframes: {
				'accordion-down': {
					from: { height: 0 },
					to: { height: 'var(--radix-accordion-content-height)' },
				},
				'accordion-up': {
					from: { height: 'var(--radix-accordion-content-height)' },
					to: { height: 0 },
				},
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
			},
		},
	},
	plugins: [require('tailwindcss-animate')],
}
