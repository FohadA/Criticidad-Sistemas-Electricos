// ------------------------------------------
//  Módulo de Mensajes Inteligentes de Criticidad
// ------------------------------------------

export function getCriticalityMessage(score: number) {
    if (score < 30) {
        return {
            level: "Baja",
            message:
                "El circuito opera dentro de parámetros seguros. No se detectan riesgos relevantes.",
            recommendation:
                "Puedes agregar nuevas cargas moderadas sin problema mientras mantengas la ocupación por debajo del 75%."
        };
    }

    if (score < 60) {
        return {
            level: "Media",
            message:
                "El circuito presenta algunos factores de riesgo, pero aún se encuentra dentro de un rango aceptable.",
            recommendation:
                "Evita agregar cargas continuas, monitorea la demanda y revisa la ocupación del breaker en horas pico."
        };
    }

    if (score < 85) {
        return {
            level: "Alta",
            message:
                "El circuito se encuentra en una zona de riesgo debido a saturación, variaciones eléctricas o envejecimiento.",
            recommendation:
                "Evita agregar más equipos, redistribuye cargas y considera aumentar la capacidad del circuito con un electricista calificado."
        };
    }

    return {
        level: "Crítica",
        message:
            "El circuito está en estado crítico. La demanda supera o se acerca peligrosamente a la capacidad del sistema.",
        recommendation:
            "Desconecta equipos de inmediato y solicita una inspección profesional. Existe riesgo térmico y de disparo del breaker."
    };
}


// --------------------------------------------------
//  Explicación en lenguaje humano basada en detalles
// --------------------------------------------------

export function explainFactors(details: any): string[] {
    const reasons: string[] = [];

    // 1. Factor de carga
    if (details.loadFactorPercentage >= 100)
        reasons.push(`La carga supera la capacidad del breaker (${details.loadFactorPercentage.toFixed(0)}%).`);
    else if (details.loadFactorPercentage >= 90)
        reasons.push(`La ocupación del breaker es muy alta (${details.loadFactorPercentage.toFixed(0)}%).`);
    else if (details.loadFactorPercentage >= 75)
        reasons.push(`La carga del circuito es elevada (${details.loadFactorPercentage.toFixed(0)}%).`);
    else if (details.loadFactorPercentage >= 60)
        reasons.push(`El circuito presenta una carga moderada (${details.loadFactorPercentage.toFixed(0)}%).`);

    // 2. Envejecimiento
    if (details.agingPenalty >= 30)
        reasons.push("El circuito tiene una antigüedad considerable que aumenta la probabilidad de falla.");
    else if (details.agingPenalty >= 15)
        reasons.push("El circuito presenta desgaste por sus años de uso.");

    // 3. Corriente
    if (details.currentPenalty >= 10)
        reasons.push("La corriente medida es elevada y genera estrés en los conductores.");
    else if (details.currentPenalty > 5)
        reasons.push("La corriente está ligeramente elevada.");

    // 4. Voltaje
    if (details.voltagePenalty >= 10)
        reasons.push("El voltaje está fuera del rango ideal para operación segura.");
    else if (details.voltagePenalty > 5)
        reasons.push("Se detecta una variación de voltaje que debe ser monitoreada.");

    // 5. Coherencia potencia
    if (details.powerPenalty >= 20)
        reasons.push("Hay una discrepancia significativa entre la potencia teórica y medida.");
    else if (details.powerPenalty === 10)
        reasons.push("Se detecta una ligera inconsistencia en la potencia medida.");

    if (reasons.length === 0)
        reasons.push("El circuito opera sin anomalías relevantes.");

    return reasons;
}
