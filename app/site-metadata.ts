// Centraliza os metadados da hospedagem em Prado e o logotipo dos cards de compartilhamento.
import type { Metadata } from "next";

// Apresenta a casa de temporada nas buscas e fornece a base HTTPS das imagens.
export const siteMetadata: Metadata = {
  metadataBase: new URL("https://www.casayamamoto.com.br"),
  title: "Casa de temporada em Prado com piscina | Casa Yamamoto Basevi",
  description: "Aluguel de temporada em Prado, Bahia, para até 14 hóspedes: 4 suítes climatizadas, piscina privativa e praia a 300 m. Consulte datas com o proprietário.",
  // Preserva o logotipo já utilizado como ícone do navegador.
  icons: {
    icon: "/logo-yamamoto.png",
    shortcut: "/logo-yamamoto.png",
  },
  // Apresenta a frase da casa e o símbolo oficial de 528 KB nos cards de compartilhamento.
  openGraph: {
    title: "Casa Yamamoto Basevi",
    description: "Seu REFÚGIO em PRADO-BA",
    siteName: "Casa Yamamoto Basevi",
    images: [
      {
        url: "/logo-symbol.png",
        width: 1774,
        height: 887,
        type: "image/png",
        alt: "Logotipo da Casa Yamamoto Basevi",
      },
    ],
    locale: "pt_BR",
    type: "website",
  },
  // Oferece o mesmo logotipo e a mesma descrição às plataformas que leem Twitter Cards.
  twitter: {
    card: "summary_large_image",
    title: "Casa Yamamoto Basevi",
    description: "Seu REFÚGIO em PRADO-BA",
    images: ["/logo-symbol.png"],
  },
};
