/**
 * HTML raporu PDF'e çevirip paylaşır.
 * - Telefon (Android/iOS): A4 PDF dosyası oluşturulur, paylaşım menüsü açılır (WhatsApp, e-posta, Dosyalar'a kaydet...).
 * - Web: rapor gizli bir çerçevede yazdırma penceresiyle açılır; "Hedef: PDF olarak kaydet" seçilerek PDF alınır.
 */
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/** A4, 72 PPI (nokta) */
const A4 = { width: 595, height: 842 };

function printHtmlOnWeb(html: string) {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument!;
  doc.open();
  doc.write(html);
  doc.close();
  // İçerik yerleşsin diye kısa bekleme; print() pencere kapanana kadar bekler.
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 1000);
  }, 300);
}

/** Döndürür: 'shared' (paylaşım menüsü açıldı) veya 'print' (yazdırma penceresi açıldı). */
export async function exportPdf(html: string, title: string): Promise<'shared' | 'print'> {
  if (Platform.OS === 'web') {
    printHtmlOnWeb(html);
    return 'print';
  }
  const { uri } = await Print.printToFileAsync({ html, ...A4 });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title });
    return 'shared';
  }
  await Print.printAsync({ uri });
  return 'print';
}
