import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Tiff’s Starbook', description: 'Little stars. Lovely things.', appleWebApp: {capable:true,title:'Starbook',statusBarStyle:'default'}, icons:{icon:'/favicon.svg'} };
export const viewport: Viewport = {width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#faf9f6'};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>) {return <html lang="en"><body>{children}</body></html>}
