import { Injectable, inject } from '@angular/core';
import { Firestore, doc, getDoc, collection, getDocs, addDoc, serverTimestamp } from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  private firestore = inject(Firestore);

  async getDocumento(coleccion: string, id: string): Promise<any> {
    try {
      const docRef = doc(this.firestore, `${coleccion}/${id}`);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      }
      return null;
    } catch (error) {
      console.error("Error en getDocumento:", error);
      return null;
    }
  }

  async getColeccion(coleccion: string): Promise<any[]> {
    try {
      const colRef = collection(this.firestore, coleccion);
      const snapshot = await getDocs(colRef);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error("Error en getColeccion:", error);
      return [];
    }
  }

  async registrarVisita(datos: any) {
    const colRef = collection(this.firestore, 'visitasSala');
    return addDoc(colRef, {
      ...datos,
      fecha: new Date().toLocaleDateString("es-MX"),
      fechaRegistro: serverTimestamp()
    });
  }

  async apartarSala(datos: any) {
    // Validación de choque de horarios
    const colRef = collection(this.firestore, 'apartadosSala');
    const snapshot = await getDocs(colRef);
    const apartados = snapshot.docs.map(doc => doc.data());

    const [hEnt, mEnt] = datos.horaEntrada.split(':').map(Number);
    const [hSal, mSal] = datos.horaSalida.split(':').map(Number);
    const inicioNueva = hEnt * 60 + mEnt;
    const finNueva = hSal * 60 + mSal;

    const choque = apartados.find((res: any) => {
      if (res.fecha !== datos.fecha) return false;

      const [hEntRes, mEntRes] = res.horaEntrada.split(':').map(Number);
      const [hSalRes, mSalRes] = res.horaSalida.split(':').map(Number);
      const inicioRes = hEntRes * 60 + mEntRes;
      const finRes = hSalRes * 60 + mSalRes;

      return (inicioNueva < finRes) && (finNueva > inicioRes);
    });

    if (choque) {
      // Usamos corchetes para evitar el error de TypeScript
      throw new Error(`La sala ya está apartada de ${choque['horaEntrada']} a ${choque['horaSalida']} por ${choque['nombre']}.`);
    }

    // Si no hay choque, guardar
    return addDoc(colRef, {
      matricula: datos.matricula,
      nombre: datos.nombre,
      fecha: datos.fecha,
      horaEntrada: datos.horaEntrada,
      horaSalida: datos.horaSalida,
      fechaRegistro: serverTimestamp()
    });
  }

  async getVisitas(): Promise<any[]> {
    const colRef = collection(this.firestore, 'visitasSala');
    const snapshot = await getDocs(colRef);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }
}