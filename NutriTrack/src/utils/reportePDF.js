import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

export const generarReportePDF = async (user, stats) => {
  try {
    // 1. Armamos la lista de alimentos en HTML
    let filasAlimentos = '';
    if (stats.historial.length > 0) {
      stats.historial.forEach((item) => {
        filasAlimentos += `
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #ddd;">${item.nombre}</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${item.calorias} kcal</td>
          </tr>
        `;
      });
    } else {
      filasAlimentos = `<tr><td colspan="2" style="padding: 8px; text-align: center;">No hay registros hoy.</td></tr>`;
    }

    // 2. Creamos el diseño del PDF usando HTML y CSS simple
    const htmlContent = `
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
          <style>
            body { font-family: 'Helvetica', sans-serif; padding: 20px; color: #333; }
            h1 { color: #2E7D32; text-align: center; }
            .resumen { background-color: #F8F9FA; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
            .macros { display: flex; justify-content: space-between; margin-bottom: 20px; text-align: center; }
            .macro-box { background-color: #fff; padding: 10px; border: 1px solid #ddd; border-radius: 8px; width: 30%; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th { background-color: #2E7D32; color: white; padding: 10px; text-align: left; }
          </style>
        </head>
        <body>
          <h1>Reporte NutriTrack</h1>
          
          <div class="resumen">
            <h2>Paciente: ${user?.nombre || 'Usuario'}</h2>
            <p><strong>Fecha de reporte:</strong> ${new Date().toLocaleDateString('es-CL')}</p>
            <p><strong>Calorías Totales Consumidas:</strong> ${stats.calorias} kcal / 2000 kcal</p>
          </div>

          <h3>Distribución de Macronutrientes</h3>
          <div class="macros">
            <div class="macro-box">
              <h4 style="color: #4CAF50; margin: 0;">Proteínas</h4>
              <p style="margin: 5px 0;">${stats.proteinas.toFixed(1)} g</p>
            </div>
            <div class="macro-box">
              <h4 style="color: #FF9800; margin: 0;">Carbohidratos</h4>
              <p style="margin: 5px 0;">${stats.carbos.toFixed(1)} g</p>
            </div>
            <div class="macro-box">
              <h4 style="color: #F44336; margin: 0;">Grasas</h4>
              <p style="margin: 5px 0;">${stats.grasas.toFixed(1)} g</p>
            </div>
          </div>

          <h3>Historial de Alimentos</h3>
          <table>
            <thead>
              <tr>
                <th>Alimento</th>
                <th style="text-align: right;">Calorías</th>
              </tr>
            </thead>
            <tbody>
              ${filasAlimentos}
            </tbody>
          </table>
          
          <p style="text-align: center; margin-top: 40px; font-size: 12px; color: #777;">
            Documento generado automáticamente por NutriTrack (HU-06).
          </p>
        </body>
      </html>
    `;

    // 3. Convertimos el HTML a un archivo PDF guardado en el celular
    const { uri } = await Print.printToFileAsync({ html: htmlContent });

    // 4. Abrimos la ventana del celular para guardar o compartir el PDF
    await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });

  } catch (error) {
    Alert.alert('Error', 'No se pudo generar el reporte PDF.');
  }
};