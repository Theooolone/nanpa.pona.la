let systems = [];

class Fraction {
	// BigInt input
	constructor(n, d = 1n) {
		if (d === 0n) throw new RangeError("0 cannot be denominator");
		if (d < 0n) {n = -n; d = -d;}
		const g = abs_bigint(gcd(n, d));
		this.n = n / g;
		this.d = d / g;
	}

	add(f) {
		const n = this.n * f.d + f.n * this.d;
		const d = this.d * f.d;
		return new Fraction(n, d);
	}

	subtract(f) {
		return this.add(f.negate());
	}

	negate() {
		return new Fraction(-this.n, this.d);
	}

	multiply(f) {
		const n = this.n * f.n;
		const d = this.d * f.d;
		return new Fraction(n, d);
	}

	divide(f) {
		return this.multiply(f.inverse());
	}

	inverse() {
		return new Fraction(this.d, this.n);
	}

	// BigInt input
	mod(m) {
		return new Fraction(this.n % (m * this.d), this.d);
	}

	// Truncates value (rounds towards zero)
	to_int() {
		return this.subtract(this.mod(1n)).n;
	}

	is_int() {
		return this.d === 1n;
	}

	sign() {
		if (is_zero()) return 0;
		if (is_negative()) return -1;
		return 1;
	}

	is_positive() {
		return this.n > 0n;
	}

	is_negative() {
		return this.n < 0n;
	}

	is_zero() {
		return this.n === 0n;
	}

	abs() {
		return this.is_negative() ? this.negate() : this;
	}

	toString() {
		let int_part = this.to_int();
		if (int_part !== 0n) {
			let frac_part = this.mod(1n).abs();
			return `${int_part} ${frac_part.n}/${frac_part.d}`;
		} else {
			return `${this.n}/${this.d}`;
		}
	}
}

class InputParseError extends Error {
	constructor(message = "Cannot parse input") {
		super(message);
		this.name = "InputParseError";
	}
}

class InputUnrepresentableError extends Error {
	constructor(message = "Cannot represent input") {
		super(message);
		this.name = "InputUnrepresentableError";
	}
}

// Should be used when the output is expected to be roughly more than 2000 characters.
// If the output is not expected to be significantly longer than the input implementations are not required to throw this error.
class OutputTooLargeError extends Error {
	constructor(message = "Output too large") {
		super(message);
		this.name = "OutputTooLargeError";
	}
}

class MultiplePossibleOutputsError extends Error {
	constructor(message = "This input can refer to multiple numbers") {
		super(message);
		this.name = "MultiplePossibleOutputsError";
	}
}

const RADIX = ".";
const GROUP_SEPERATOR = ",";
const REPETEND_MARKER = "r";
const DIVISION = "/";
const EXPONENT_MARKER = "e";

// LEGAL INPUTS:
// X is an InputNumber.
// Z is an InputNumber OR InputScientificNotation.
// XeX - InputScientificNotation (The second X can only be an integer)
// X - InputNumber
// Z/Z - InputFraction
// Z Z/Z - InputMixedFraction

// A single decimal number, multiple are found in expressions like "8/9" or "1.35e7"
// Constructor should only have valid single numbers passed into it, like "1.25", "0", "-1.0r3", "1,000,000", etc. "1/2" and "6e4" won't work.
class InputNumber {
	constructor(string, base) {
		this.input = string;
		this.input_base = base;

		let int_and_frac_part = string.split(RADIX);
		if (int_and_frac_part.length > 2) throw new InputParseError("Only one radix point allowed");
		this.input_int_part = int_and_frac_part[0];
		this.input_frac_part = int_and_frac_part[1]; // Can be undefined

		let negative = false;
		if (this.input_int_part[0] === "-") {
			negative = true;
			this.input_int_part = this.input_int_part.slice(1);
		}

		this.input_int_part_groups = this.input_int_part.split(GROUP_SEPERATOR);
		if (this.input_int_part_groups.includes("") && this.input_int_part_groups.length > 1) throw new InputParseError("Invalid grouping");

		this.int_part_digits = this.input_int_part.replaceAll(GROUP_SEPERATOR, "");

		// These two not included as an object parameter as they differ in the case of values with "r9".
		// Example: "0.r9" should have an integer part of 1n. input_int_part should be 0 because it should exactly reflect what is entered.
		let int_part = digits_to_bigint(this.int_part_digits, base);
		let frac_part = fractional_part_to_fraction(int_and_frac_part[1] ?? "0", base);

		if (negative) {
			frac_part.n = -frac_part.n;
			int_part = -int_part;
		}

		if (this.input_frac_part) {
			let repeating_and_nonrepeating_part = this.input_frac_part.split(REPETEND_MARKER);
			if (repeating_and_nonrepeating_part.length > 2) throw new InputParseError("Only one repetend marker allowed");
			this.input_frac_part_non_repetend = repeating_and_nonrepeating_part[0];
			this.input_frac_part_repetend = repeating_and_nonrepeating_part[1]; // Can be undefined
		}

		this.value = new Fraction(int_part).add(frac_part);
	}
}

class InputScientificNotation {
	//
	constructor(string, base) {
		this.input = string;
		this.input_base = base;
		let significand_and_exponent = string.split(EXPONENT_MARKER);
		if (significand_and_exponent.length < 2) throw new InputParseError("Input isn't scientific notation");
		if (significand_and_exponent.length > 2) throw new InputParseError("Only one scientific notation marker allowed");
		if (significand_and_exponent.includes("")) throw new InputParseError("Scientific notation must include both a significand and exponent");
		this.significand = new InputNumber(significand_and_exponent[0], base);
		this.exponent = new InputNumber(significand_and_exponent[1], base);
		if (!this.exponent.value.is_int()) throw new InputUnrepresentableError("Exponent must be an integer");

		let exponent = this.exponent.value.to_int()
		let magnitude = new Fraction(BigInt(base) ** abs_bigint(exponent));
		if (exponent < 0n) {
			magnitude = magnitude.inverse()
		}
		this.value = this.significand.value.multiply(magnitude);
	}
}

function to_InputNumber_or_InputScientificNotation(string, base) {
	if (string.split(EXPONENT_MARKER).length > 1) {
		return new InputScientificNotation(string, base);
	} else {
		return new InputNumber(string, base);
	}
}

// numerator and denominator can be InputNumber or InputScientificNotation.
class InputFraction {
	constructor(string, base) {
		this.input_string = string;
		this.input_base = base;
		let numerator_and_denominator = string.split(DIVISION);
		if (numerator_and_denominator.length < 2) throw new InputParseError("Input isn't a fraction");
		if (numerator_and_denominator.length > 2) throw new InputParseError("Only one fraction allowed");
		if (numerator_and_denominator.includes("")) throw new InputParseError("Fractions must include both a numerator and denominator");
		this.numerator = to_InputNumber_or_InputScientificNotation(numerator_and_denominator[0], base);
		this.denominator = to_InputNumber_or_InputScientificNotation(numerator_and_denominator[1], base);
		this.value = this.numerator.value.divide(this.denominator.value);
	}
}

class InputMixedFraction {
	constructor(string, base) {
		this.input_string = string;
		this.input_base = base;
		let whole_and_fraction_parts = string.split(" ");
		if (whole_and_fraction_parts.length < 2) throw new InputParseError("Input isn't a mixed fraction");
		if (whole_and_fraction_parts.length > 2) throw new InputParseError("Only one fraction allowed");
		if (whole_and_fraction_parts.includes("")) throw new InputParseError("Fractions must include both a numerator and denominator");
		this.whole_part = to_InputNumber_or_InputScientificNotation(whole_and_fraction_parts[0], base);
		this.fraction = new InputFraction(whole_and_fraction_parts[1], base);
		if (this.fraction.numerator.value.is_negative() || this.fraction.denominator.value.is_negative()) {
			throw new InputParseError("Both numerator and denominator must be positive in a mixed fraction");
		}
		if (this.whole_part.value.is_positive()) {
			this.value = this.whole_part.value.add(this.fraction.value);
		} else {
			this.value = this.whole_part.value.subtract(this.fraction.value);
		}
	}
}

function to_input(string, base = 10) {
	if (string.split(" ").length > 1) {
		return new InputMixedFraction(string, base);
	} else if (string.split(DIVISION).length > 1) {
		return new InputFraction(string, base);
	} else {
		return to_InputNumber_or_InputScientificNotation(string, base);
	}
}

// Introduces precision errors.
function numstr_to_number(numstr) {
	return Number(numstr);
}

function abs_bigint(n) {
	return n >= 0 ? n : -n;
}

const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const MAX_BASE = DIGITS.length;

function digits_to_bigint(s, base = 10) {
	if (!Number.isInteger(base) || base < 2 || base > MAX_BASE) {
		throw new RangeError(`Base must be an int from 2 to ${MAX_BASE}`);
	}

	const b = BigInt(base);
	let result = 0n;

	for (const ch of s) {
		const digit = DIGITS.indexOf(ch);
		if (digit === -1 || digit >= base) {
			throw new InputParseError(`Invalid digit "${ch}" for base ${base}`);
		}
		result = result * b + BigInt(digit);
	}

	return result;
}

function from_base(intstr, base = 10) {
	let s = intstr;
	let negative = false;

	if (s[0] === "-" || s[0] === "+") {
		negative = s[0] === "-";
		s = s.slice(1);
	}
	if (s === "") {
		throw new SyntaxError("Cannot convert empty string to BigInt");
	}

	const result = digits_to_bigint(s, base);
	return negative ? -result : result;
}

function to_base(bigint, base = 10) {
	if (base == 10) {
		return String(bigint);
	}
	if (!Number.isInteger(base) || base < 2 || base > DIGITS.length) {
		throw new RangeError(`Base must be an int from 2 to ${MAX_BASE}`);
	}
	bigint = BigInt(bigint);
	if (bigint == 0n) {
		return "0";
	}
	const negative = bigint < 0n;
	if (negative) {
		bigint = -bigint;
	}
	const b = BigInt(base);
	const out = [];
	while (bigint > 0n) {
		out.push(DIGITS[Number(bigint % b)]);
		bigint /= b;
	}
	if (negative) {
		out.push("-");
	}
	return out.reverse().join("");
}

// Converts "5" to 1/2 and "125" to 1/8 and stuff
function fractional_part_to_fraction(str, base = 10) {
	const [a = "", r = ""] = str.split("r");
	const b = BigInt(base);
	const n = BigInt(a.length);
	const m = BigInt(r.length);
	const A = digits_to_bigint(a, base);
	const B = digits_to_bigint(r, base);

	let num, den;
	if (r.length === 0) {
		num = A;
		den = b ** n;
	} else {
		const rep = b ** m - 1n;
		num = A * rep + B;
		den = b ** n * rep;
	}

	return new Fraction(num, den);
}

function gcd(x, y) {
	while (y) [x, y] = [y, x % y];
	return x;
}

function split_words(string) {
	return string.split(/\s+/).filter((word) => word !== "");
}

addEventListener("DOMContentLoaded", (event) => {
	let to_input_element = document.querySelector('#to_input')
	let to_output_element = document.querySelector('#to_output')
	to_input_element.addEventListener("input", (_) => {
		try {
			to_output_element.innerHTML = Object.values(systems)[0].to(to_input(to_input_element.value, 10));
		} catch(e) {
			to_output_element.innerHTML = e.message + "!";
		}
	})

	let from_input_element = document.querySelector('#from_input')
	let from_output_element = document.querySelector('#from_output')
	from_input_element.addEventListener("input", (_) => {
		try {
			from_output_element.innerHTML = Object.values(systems)[0].from(from_input_element.value, 10);
		} catch(e) {
			from_output_element.innerHTML = e.message + "!";
		}
	})
})
