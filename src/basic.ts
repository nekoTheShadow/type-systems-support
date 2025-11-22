import { parseArith } from "npm:tiny-ts-parser@^0.1.6";

type Term =
    | { tag: "true" }
    | { tag: "false" }
    | {
        tag: "if";
        cond: Term;
        thn: Term;
        els: Term;
    }
    | {
        tag: "number";
        n: number;
    }
    | { tag: "add"; left: Term; right: Term }
    | { tag: "var"; name: string }
    | { tag: "func"; params: Param[]; body: Term }
    | { tag: "call"; func: Term; args: Term[] }
    | { tag: "seq"; body: Term; rest: Term }
    | { tag: "const"; name: string; init: Term; rest: Term };

type Type = { tag: "Boolean" } | { tag: "Number" } | {
    tag: "Func";
    params: Param[];
    retType: Type;
};

type Param = { name: string; type: Type };

type TypeEnv = Record<string, Type>;

function typeEq(ty1: Type, ty2: Type): boolean {
    switch (ty2.tag) {
        case "Boolean":
            return ty1.tag === "Boolean";
        case "Number":
            return ty1.tag === "Number";
        case "Func":
            if (ty1.tag !== "Func") {
                return false;
            }
            if (ty1.params.length !== ty2.params.length) {
                return false;
            }
            for (let i = 0; i < ty1.params.length; i++) {
                if (!typeEq(ty1.params[i].type, ty2.params[i].type)) {
                    return false;
                }
            }
            if (!typeEq(ty1.retType, ty2.retType)) {
                return false;
            }
            return true;
    }
}

function typecheck(t: Term): Type {
    switch (t.tag) {
        case "true":
            return { tag: "Boolean" };
        case "false":
            return { tag: "Boolean" };
        case "if": {
            const condTy = typecheck(t.cond);
            if (condTy.tag !== "Boolean") {
                throw "boolean expected";
            }
            const thnTy = typecheck(t.thn);
            const elsTy = typecheck(t.els);
            if (!typeEq(thnTy, elsTy)) {
                throw "then and else have different types";
            }
            return thnTy;
        }
        case "number":
            return { tag: "Number" };
        case "add": {
            const leftTy = typecheck(t.left);
            if (leftTy.tag !== "Number") {
                throw "number expected";
            }
            const rightTy = typecheck(t.right);
            if (rightTy.tag !== "Number") {
                throw "number expected";
            }
            return { tag: "Number" };
        }
        default:
            throw new Error("not implemented yet");
    }
}
